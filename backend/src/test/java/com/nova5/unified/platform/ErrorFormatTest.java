package com.nova5.unified.platform;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@WebMvcTest(controllers = ErrorFormatTest.SampleController.class)
@AutoConfigureMockMvc(addFilters = false)
@org.springframework.context.annotation.Import(ErrorFormatTest.SampleController.class)
class ErrorFormatTest {

    record Sample(@NotBlank(message = "Enter a title.") String title) {}

    @RestController
    static class SampleController {
        @PostMapping("/sample")
        void create(@Valid @RequestBody Sample sample) {}

        @GetMapping("/sample/failure")
        void fail() {
            throw new IllegalStateException("internal detail");
        }
    }

    @Autowired MockMvc http;

    @Test
    void invalidFieldsAreNamed() throws Exception {
        http.perform(
                        post("/sample")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"title\":\" \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("title"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("Enter a title."));
    }

    @Test
    void brokenJsonIsABadRequest() throws Exception {
        http.perform(post("/sample").contentType(MediaType.APPLICATION_JSON).content("{"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));
    }

    @Test
    void unexpectedFailuresHideInternalDetails() throws Exception {
        http.perform(get("/sample/failure"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value("SERVER_ERROR"))
                .andExpect(content().string(not(containsString("internal detail"))));
    }
}
