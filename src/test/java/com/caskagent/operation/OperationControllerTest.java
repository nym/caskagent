package com.caskagent.operation;

import com.caskagent.TestCleanup;
import com.caskagent.asset.Asset;
import com.caskagent.asset.AssetRepository;
import com.caskagent.asset.AssetType;
import com.caskagent.asset.AssetTypeRepository;
import com.caskagent.identity.AppUserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OperationControllerTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AssetTypeRepository assetTypes;
    @Autowired AssetRepository assets;
    @Autowired AppUserRepository users;
    @Autowired TestCleanup cleanup;

    Long assetId;

    @BeforeEach
    void seed() {
        cleanup.wipe();
        var type = assetTypes.save(new AssetType("Macallan-18yr", "whisky"));
        var owner = users.findById(1L).orElseThrow();
        assetId = assets.save(new Asset(owner, type, "whisky", "macallan-op-1", "Macallan op test")).getId();
    }

    @Test
    void operationCreatesProvenanceInSameTransaction() throws Exception {
        var fill = json.writeValueAsString(new OperationController.OperationRequest(
            "fill", Map.of("volume_litres", 200)));

        mvc.perform(post("/api/assets/" + assetId + "/operations")
                .contentType(MediaType.APPLICATION_JSON).content(fill))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.type").value("fill"));

        mvc.perform(get("/api/assets/" + assetId + "/provenance"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].summary").value("Fill: 200L"));

        mvc.perform(get("/api/assets/" + assetId + "/operations"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void angelsShareDerivedFromFillAndLatestRegauge() throws Exception {
        var fill = json.writeValueAsString(new OperationController.OperationRequest(
            "fill", Map.of("volume_litres", 200)));
        var regauge1 = json.writeValueAsString(new OperationController.OperationRequest(
            "regauge", Map.of("volume_litres", 198)));
        var regauge2 = json.writeValueAsString(new OperationController.OperationRequest(
            "regauge", Map.of("volume_litres", 195)));

        mvc.perform(post("/api/assets/" + assetId + "/operations")
            .contentType(MediaType.APPLICATION_JSON).content(fill)).andExpect(status().isCreated());
        mvc.perform(post("/api/assets/" + assetId + "/operations")
            .contentType(MediaType.APPLICATION_JSON).content(regauge1)).andExpect(status().isCreated());
        mvc.perform(post("/api/assets/" + assetId + "/operations")
            .contentType(MediaType.APPLICATION_JSON).content(regauge2)).andExpect(status().isCreated());

        // (200 - 195) / 200 * 100 = 2.5
        mvc.perform(get("/api/assets/" + assetId + "/angels-share"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.cumulativePct").value(2.5));
    }

    @Test
    void angelsShareIsZeroWithFillButNoRegauge() throws Exception {
        var fill = json.writeValueAsString(new OperationController.OperationRequest(
            "fill", Map.of("volume_litres", 100)));
        mvc.perform(post("/api/assets/" + assetId + "/operations")
            .contentType(MediaType.APPLICATION_JSON).content(fill)).andExpect(status().isCreated());

        mvc.perform(get("/api/assets/" + assetId + "/angels-share"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.cumulativePct").value(0));
    }

    @Test
    void invalidTypeReturns400() throws Exception {
        var bad = json.writeValueAsString(new OperationController.OperationRequest(
            "explode", Map.of()));

        mvc.perform(post("/api/assets/" + assetId + "/operations")
                .contentType(MediaType.APPLICATION_JSON).content(bad))
            .andExpect(status().isBadRequest());
    }

    @Test
    void unknownAssetReturns404() throws Exception {
        var fill = json.writeValueAsString(new OperationController.OperationRequest(
            "fill", Map.of("volume_litres", 1)));
        mvc.perform(post("/api/assets/999999/operations")
                .contentType(MediaType.APPLICATION_JSON).content(fill))
            .andExpect(status().isNotFound());
    }
}
