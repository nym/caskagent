package com.caskagent.issue;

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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class IssueDetectorServiceTest {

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
        assetId = assets.save(new Asset(owner, type, "whisky", "macallan-issue-1", "Macallan issue test")).getId();
    }

    @Test
    void smallVolumeDropDoesNotRaiseIssues() throws Exception {
        postOp("fill", Map.of("volume_litres", 200, "abv", 50));
        postOp("regauge", Map.of("volume_litres", 198, "abv", 49.9));

        mvc.perform(get("/api/assets/" + assetId + "/issues"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void largeVolumeDropRaisesBulkDrop() throws Exception {
        postOp("fill", Map.of("volume_litres", 200));
        postOp("regauge", Map.of("volume_litres", 180)); // 10% drop > 5%

        mvc.perform(get("/api/assets/" + assetId + "/issues"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].type").value("bulk_drop"))
            .andExpect(jsonPath("$[0].severity").value("high"));
    }

    @Test
    void largeLpaDropRaisesLpaDrop() throws Exception {
        postOp("fill", Map.of("volume_litres", 200, "abv", 50));
        postOp("regauge", Map.of("volume_litres", 198, "abv", 48));

        mvc.perform(get("/api/assets/" + assetId + "/issues"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.type == 'LPA_drop')]").exists());
    }

    @Test
    void repeatedRegaugesDoNotPileUpIssues() throws Exception {
        postOp("fill", Map.of("volume_litres", 200));
        postOp("regauge", Map.of("volume_litres", 180)); // raises bulk_drop
        postOp("regauge", Map.of("volume_litres", 175)); // would raise again — dedup
        postOp("regauge", Map.of("volume_litres", 170)); // ditto

        mvc.perform(get("/api/assets/" + assetId + "/issues"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void detectorOnlyRunsOnRegauge() throws Exception {
        postOp("fill", Map.of("volume_litres", 200));
        postOp("disgorge", Map.of("volume_litres", 100));

        mvc.perform(get("/api/assets/" + assetId + "/issues"))
            .andExpect(jsonPath("$.length()").value(0));
    }

    private void postOp(String type, Map<String, Object> payload) throws Exception {
        var body = json.writeValueAsString(new OperationController.OperationRequest(type, payload));
        mvc.perform(post("/api/assets/" + assetId + "/operations")
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated());
    }
}
