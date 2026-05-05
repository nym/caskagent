package com.caskagent.publicpage;

import com.caskagent.TestCleanup;
import com.caskagent.asset.Asset;
import com.caskagent.asset.AssetRepository;
import com.caskagent.asset.AssetType;
import com.caskagent.asset.AssetTypeRepository;
import com.caskagent.identity.AppUserRepository;
import com.caskagent.operation.OperationController;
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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PublicAssetControllerTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AssetTypeRepository assetTypes;
    @Autowired AssetRepository assets;
    @Autowired AppUserRepository users;
    @Autowired TestCleanup cleanup;

    Long publicAssetId;
    Long privateAssetId;

    @BeforeEach
    void seed() {
        cleanup.wipe();
        // V2 migration repopulates Macallan-18yr and Appleton-21yr after wipe.
        var owner = users.findById(1L).orElseThrow();
        var macallan = assetTypes.save(new AssetType("Macallan-18yr-PT", "whisky"));

        var pub = new Asset(owner, macallan, "whisky", "macallan-public", "Macallan (public)");
        pub.setPoetry("Smoke and time, time and oak");
        pub.setPublic(true);
        publicAssetId = assets.save(pub).getId();

        var priv = new Asset(owner, macallan, "whisky", "macallan-private", "Macallan (private)");
        priv.setPublic(false);
        privateAssetId = assets.save(priv).getId();
    }

    @Test
    void publicAssetRendersHtmlWithSeoMeta() throws Exception {
        mvc.perform(get("/a/macallan-public"))
            .andExpect(status().isOk())
            .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML))
            .andExpect(content().string(containsString("Macallan (public)")))
            .andExpect(content().string(containsString("Smoke and time, time and oak")))
            .andExpect(content().string(containsString("og:title")))
            .andExpect(content().string(containsString("rel=\"canonical\"")))
            .andExpect(content().string(containsString("/a/macallan-public/qr.png")));
    }

    @Test
    void privateAssetReturns404() throws Exception {
        mvc.perform(get("/a/macallan-private"))
            .andExpect(status().isNotFound());
    }

    @Test
    void unknownSlugReturns404() throws Exception {
        mvc.perform(get("/a/does-not-exist"))
            .andExpect(status().isNotFound());
    }

    @Test
    void qrEndpointReturnsPng() throws Exception {
        var bytes = mvc.perform(get("/a/macallan-public/qr.png"))
            .andExpect(status().isOk())
            .andExpect(header().string("Content-Type", startsWith("image/png")))
            .andReturn().getResponse().getContentAsByteArray();
        // PNG signature: 89 50 4E 47
        assert bytes[0] == (byte) 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
            : "bytes are not a PNG signature";
    }

    @Test
    void publicPageIncludesAngelsShareIfRegaugePresent() throws Exception {
        var fill = json.writeValueAsString(new OperationController.OperationRequest(
            "fill", Map.of("volume_litres", 200)));
        var regauge = json.writeValueAsString(new OperationController.OperationRequest(
            "regauge", Map.of("volume_litres", 195)));
        mvc.perform(post("/api/assets/" + publicAssetId + "/operations")
            .contentType(MediaType.APPLICATION_JSON).content(fill)).andExpect(status().isCreated());
        mvc.perform(post("/api/assets/" + publicAssetId + "/operations")
            .contentType(MediaType.APPLICATION_JSON).content(regauge)).andExpect(status().isCreated());

        mvc.perform(get("/a/macallan-public"))
            .andExpect(status().isOk())
            .andExpect(content().string(containsString("2.5"))); // (200-195)/200*100
    }
}
