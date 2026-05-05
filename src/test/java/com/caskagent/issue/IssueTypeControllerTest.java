package com.caskagent.issue;

import com.caskagent.TestCleanup;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class IssueTypeControllerTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired TestCleanup cleanup;

    @BeforeEach
    void cleanupCustomIssueTypes() {
        cleanup.wipe();
    }

    @Test
    void listIncludesSeededTypes() throws Exception {
        mvc.perform(get("/api/issue-types"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.name == 'LPA_drop')]").exists())
            .andExpect(jsonPath("$[?(@.name == 'bulk_drop')]").exists());
    }

    @Test
    void crudRoundTrip() throws Exception {
        var create = json.writeValueAsString(new IssueTypeController.IssueTypeRequest(
            "mold_detected", "Visible mold growth", "medium"));

        var location = mvc.perform(post("/api/issue-types")
                .contentType(MediaType.APPLICATION_JSON).content(create))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("mold_detected"))
            .andReturn().getResponse().getHeader("Location");

        var update = json.writeValueAsString(new IssueTypeController.IssueTypeRequest(
            "mold_detected", "Visible mold growth on surface", "high"));

        mvc.perform(put(location).contentType(MediaType.APPLICATION_JSON).content(update))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.severity").value("high"));

        mvc.perform(delete(location))
            .andExpect(status().isNoContent());

        mvc.perform(get(location))
            .andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidSeverity() throws Exception {
        var bad = json.writeValueAsString(new IssueTypeController.IssueTypeRequest(
            "weird_thing", "x", "catastrophic"));

        mvc.perform(post("/api/issue-types").contentType(MediaType.APPLICATION_JSON).content(bad))
            .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsDuplicateName() throws Exception {
        var dup = json.writeValueAsString(new IssueTypeController.IssueTypeRequest(
            "LPA_drop", "duplicate", "high"));

        mvc.perform(post("/api/issue-types").contentType(MediaType.APPLICATION_JSON).content(dup))
            .andExpect(status().isConflict());
    }
}
