package com.caskagent.asset;

import com.caskagent.TestCleanup;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AssetControllerTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AssetTypeRepository assetTypes;
    @Autowired WarehouseRepository warehouses;
    @Autowired LocationRepository locations;
    @Autowired AssetRepository assets;
    @Autowired TestCleanup cleanup;

    Long whiskyTypeId;
    Long rumTypeId;
    Long warehouseId;

    @BeforeEach
    void seed() {
        cleanup.wipe();
        whiskyTypeId = assetTypes.save(new AssetType("Macallan-18yr", "whisky")).getId();
        rumTypeId = assetTypes.save(new AssetType("Appleton-21yr", "rum")).getId();
        warehouseId = warehouses.save(new Warehouse("Warehouse A")).getId();
    }

    @Test
    void createAndGetRoundTrip() throws Exception {
        var body = json.writeValueAsString(new AssetController.AssetRequest(
            "whisky", whiskyTypeId, "macallan-001", "Macallan #001", "Cask-aged in oak", null, false,
            List.of("supplier-a", "distillery-x"), null));

        var location = mvc.perform(post("/api/assets")
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.slug").value("macallan-001"))
            .andExpect(jsonPath("$.kind").value("whisky"))
            .andExpect(jsonPath("$.tags.length()").value(2))
            .andReturn().getResponse().getHeader("Location");

        mvc.perform(get(location))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Macallan #001"))
            .andExpect(jsonPath("$.ownerId").value(1));
    }

    @Test
    void updateChangesFieldsAndTags() throws Exception {
        var body = json.writeValueAsString(new AssetController.AssetRequest(
            "rum", rumTypeId, "appleton-007", "Appleton 7", null, null, true, List.of("aged"), null));

        var loc = mvc.perform(post("/api/assets")
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated())
            .andReturn().getResponse().getHeader("Location");

        var update = json.writeValueAsString(new AssetController.AssetRequest(
            "rum", rumTypeId, "appleton-007", "Appleton 7 (Reserve)", "rich molasses notes all the way",
            "https://x/y.jpg", true, List.of("aged", "reserve"), null));

        mvc.perform(put(loc).contentType(MediaType.APPLICATION_JSON).content(update))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Appleton 7 (Reserve)"))
            .andExpect(jsonPath("$.poetry").value("rich molasses notes all the way"))
            .andExpect(jsonPath("$.tags.length()").value(2));
    }

    @Test
    void filterByTagAndWarehouse() throws Exception {
        var a = json.writeValueAsString(new AssetController.AssetRequest(
            "whisky", whiskyTypeId, "a-1", "A1", null, null, false, List.of("export"), null));
        var b = json.writeValueAsString(new AssetController.AssetRequest(
            "rum", rumTypeId, "b-1", "B1", null, null, false, List.of("local"), null));

        mvc.perform(post("/api/assets").contentType(MediaType.APPLICATION_JSON).content(a))
            .andExpect(status().isCreated());
        mvc.perform(post("/api/assets").contentType(MediaType.APPLICATION_JSON).content(b))
            .andExpect(status().isCreated());

        var aSaved = assets.findBySlug("a-1").orElseThrow();
        locations.save(new Location(warehouses.findById(warehouseId).orElseThrow(),
            1, 1, 1, "racked", aSaved));

        mvc.perform(get("/api/assets").param("tag", "export"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].slug").value("a-1"));

        mvc.perform(get("/api/warehouses/" + warehouseId + "/assets"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].slug").value("a-1"));
    }

    @Test
    void duplicateSlugReturns409() throws Exception {
        var body = json.writeValueAsString(new AssetController.AssetRequest(
            "whisky", whiskyTypeId, "dup-1", "Original", null, null, false, List.of(), null));

        mvc.perform(post("/api/assets").contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated());

        mvc.perform(post("/api/assets").contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isConflict());
    }

    @Test
    void documentsRoundTrip() throws Exception {
        var docs = List.of(
            Map.of("name", "Cooperage cert", "url", "https://x/cert.pdf"),
            Map.of("name", "Tasting notes",  "url", "https://x/notes.md"));
        var body = json.writeValueAsString(new AssetController.AssetRequest(
            "whisky", whiskyTypeId, "doc-1", "Doc 1", null, null, false, List.of(), docs));

        var loc = mvc.perform(post("/api/assets")
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.documents.length()").value(2))
            .andReturn().getResponse().getHeader("Location");

        mvc.perform(get(loc))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.documents[0].name").value("Cooperage cert"))
            .andExpect(jsonPath("$.documents[1].url").value("https://x/notes.md"));
    }

    @Test
    void invalidKindReturns400() throws Exception {
        var body = json.writeValueAsString(new AssetController.AssetRequest(
            "vodka", whiskyTypeId, "veg-1", "Veg", null, null, false, List.of(), null));

        mvc.perform(post("/api/assets").contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isBadRequest());
    }
}
