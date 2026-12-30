package com.nova5.unified.platform;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Runs the real application against the real PostgreSQL test database. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FoundationIntegrationTest {

    @Autowired MockMvc http;
    @Autowired JdbcClient database;

    @Test
    void usesTheTestDatabase() {
        String name = database.sql("select current_database()").query(String.class).single();
        assertThat(name).isEqualTo("unified_test");
    }

    @Test
    void healthIsPublicAndReportsTheDatabase() throws Exception {
        http.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"))
                .andExpect(header().exists("X-Trace-Id"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }

    @Test
    void everythingElseNeedsSignIn() throws Exception {
        http.perform(get("/api/v1/anything"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("NOT_SIGNED_IN"))
                .andExpect(jsonPath("$.traceId").isNotEmpty());
    }

    @Test
    void changesWithoutAntiForgeryTokenAreRefused() throws Exception {
        http.perform(post("/api/v1/health").with(user("someone")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_ALLOWED"));
    }

    @Test
    void unknownAddressAndWrongMethodUseTheStandardError() throws Exception {
        http.perform(get("/api/v1/missing").with(user("someone")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        http.perform(post("/api/v1/health").with(user("someone")).with(csrf()))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.code").value("METHOD_NOT_ALLOWED"));
    }

    @Test
    void applicationAccountCannotChangeTheDatabaseStructure() {
        assertThatThrownBy(
                        () -> database.sql("create table identity.not_allowed (id int)").update())
                .isInstanceOf(DataAccessException.class);
    }
}
