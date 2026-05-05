package com.caskagent.asset;

import com.caskagent.TestCleanup;
import com.caskagent.identity.AppUserRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WarehouseControllerTest {

    @Autowired MockMvc mvc;
    @Autowired WarehouseRepository warehouses;
    @Autowired LocationRepository locations;
    @Autowired AssetTypeRepository assetTypes;
    @Autowired AssetRepository assets;
    @Autowired AppUserRepository users;
    @Autowired TestCleanup cleanup;

    Long glenrothesId;
    Long strandId;

    @BeforeEach
    void seed() {
        cleanup.wipe();

        glenrothesId = warehouses.save(new Warehouse(
            "Glenrothes", "Where it all began",
            "Our first warehouse, now home to many of our mature and rare casks.",
            25000, 8000,
            List.of("Dunnage", "Racking", "Palletised"),
            Map.of("racked", new BigDecimal("0.600"),
                   "palletized", new BigDecimal("0.360"),
                   "dunnage", new BigDecimal("0.040"))
        )).getId();

        strandId = warehouses.save(new Warehouse(
            "Strand", "Long-term maturation and transfers",
            "Younger stock for long-term maturation, plus transfers and new fills.",
            55000, 20000,
            List.of("Dunnage", "Palletised"),
            Map.of("racked", new BigDecimal("0.000"),
                   "palletized", new BigDecimal("0.900"),
                   "dunnage", new BigDecimal("0.100"))
        )).getId();

        // Two casks pinned into Glenrothes so currentCaskCount > 0 there
        var owner = users.findById(1L).orElseThrow();
        var type = assetTypes.save(new AssetType("Macallan-12yr", "whisky"));
        var glen = warehouses.findById(glenrothesId).orElseThrow();
        for (int i = 0; i < 2; i++) {
            var asset = assets.save(new Asset(owner, type, "whisky", "g-" + i, "G #" + i));
            locations.save(new Location(glen, 1, 1, i + 1, "racked", asset));
        }
    }

    @Test
    void listReturnsMarketingFieldsAndOccupancy() throws Exception {
        mvc.perform(get("/api/warehouses"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].name").value("Glenrothes"))
            .andExpect(jsonPath("$[0].tagline").value("Where it all began"))
            .andExpect(jsonPath("$[0].capacityCasks").value(8000))
            .andExpect(jsonPath("$[0].currentCaskCount").value(2))
            .andExpect(jsonPath("$[0].storageTypes[0]").value("Dunnage"))
            .andExpect(jsonPath("$[0].storageMix.racked").value(0.6))
            .andExpect(jsonPath("$[0].storageMix.palletized").value(0.36))
            .andExpect(jsonPath("$[0].storageMix.dunnage").value(0.04))
            .andExpect(jsonPath("$[1].name").value("Strand"))
            .andExpect(jsonPath("$[1].currentCaskCount").value(0))
            .andExpect(jsonPath("$[1].storageMix.racked").value(0.0))
            .andExpect(jsonPath("$[1].storageMix.palletized").value(0.9))
            .andExpect(jsonPath("$[1].storageMix.dunnage").value(0.1));
    }

    @Test
    void getByIdReturnsSingleWarehouse() throws Exception {
        mvc.perform(get("/api/warehouses/" + strandId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Strand"))
            .andExpect(jsonPath("$.areaSqft").value(55000));
    }

    @Test
    void getUnknownWarehouseReturns404() throws Exception {
        mvc.perform(get("/api/warehouses/99999"))
            .andExpect(status().isNotFound());
    }

    @Test
    void listExcludesWarehousesWithoutMarketingData() throws Exception {
        // Bulk demo warehouses (created via the simple constructor with no
        // capacity_casks) must not appear in the marketing list.
        warehouses.save(new Warehouse("Bulk Storage"));

        mvc.perform(get("/api/warehouses"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[*].name", org.hamcrest.Matchers.not(
                org.hamcrest.Matchers.hasItem("Bulk Storage"))));
    }
}
