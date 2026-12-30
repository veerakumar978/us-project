package com.nova5.unified.platform.security;

import com.nova5.unified.platform.web.ApiError;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderNotFoundException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import tools.jackson.databind.json.JsonMapper;

/** Access is refused unless a rule here allows it. */
@Configuration
class SecurityConfiguration {

    private final JsonMapper json;

    SecurityConfiguration(JsonMapper json) {
        this.json = json;
    }

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(requests ->
                        requests.requestMatchers(HttpMethod.GET, "/api/v1/health")
                                .permitAll()
                                .anyRequest()
                                .authenticated())
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .headers(headers ->
                        headers.contentSecurityPolicy(csp ->
                                csp.policyDirectives("default-src 'none'; frame-ancestors 'none'")))
                .exceptionHandling(errors ->
                        errors.authenticationEntryPoint((request, response, e) ->
                                        write(
                                                response,
                                                401,
                                                "NOT_SIGNED_IN",
                                                "Sign in to continue."))
                                .accessDeniedHandler((request, response, e) ->
                                        write(
                                                response,
                                                403,
                                                "NOT_ALLOWED",
                                                "You do not have access to this" + " action.")))
                .build();
    }

    /** No sign-in method exists before Step 8. This also stops Spring creating a default user. */
    @Bean
    AuthenticationManager noSignInYet() {
        return authentication -> {
            throw new ProviderNotFoundException("Sign-in is not available yet");
        };
    }

    private void write(HttpServletResponse response, int status, String code, String message)
            throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        json.writeValue(response.getOutputStream(), ApiError.of(code, message));
    }
}
