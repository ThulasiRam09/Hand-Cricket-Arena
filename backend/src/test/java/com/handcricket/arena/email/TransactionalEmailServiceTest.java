package com.handcricket.arena.email;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.handcricket.arena.repository.EmailDeliveryEventRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;

@DisplayName("TransactionalEmailService Provider Auto-Detection & Sender Resolution")
class TransactionalEmailServiceTest {

    private TransactionalEmailService newService(JavaMailSender mailSender) {
        return new TransactionalEmailService(
                mock(EmailDeliveryEventRepository.class),
                new ObjectMapper(),
                mailSender
        );
    }

    @Test
    @DisplayName("Auto-detects Resend when RESEND_API_KEY is set (including quotes/whitespace)")
    void autoDetectsResendAndDefaultsSender() {
        TransactionalEmailService svc = newService(null);
        ReflectionTestUtils.setField(svc, "provider", "auto");
        ReflectionTestUtils.setField(svc, "resendApiKey", "  \"re_test_12345\"  ");
        ReflectionTestUtils.setField(svc, "fromEmail", "");

        assertEquals("resend", svc.resolveProvider());
        assertEquals("HandCricket Arena <onboarding@resend.dev>", svc.resolveFromAddress("resend"));

        ReflectionTestUtils.setField(svc, "fromEmail", " 'HandCricket <no-reply@example.com>' ");
        assertEquals("HandCricket <no-reply@example.com>", svc.resolveFromAddress("resend"));
    }

    @Test
    @DisplayName("Auto-detects SMTP when SMTP_HOST and JavaMailSender are present and falls back to SMTP_USERNAME")
    void autoDetectsSmtpAndDefaultsSenderToUsername() {
        TransactionalEmailService svc = newService(mock(JavaMailSender.class));
        ReflectionTestUtils.setField(svc, "provider", "");
        ReflectionTestUtils.setField(svc, "resendApiKey", "");
        ReflectionTestUtils.setField(svc, "sendgridApiKey", "");
        ReflectionTestUtils.setField(svc, "smtpHost", "smtp.gmail.com");
        ReflectionTestUtils.setField(svc, "smtpUsername", "owner@gmail.com");
        ReflectionTestUtils.setField(svc, "fromEmail", "");

        assertEquals("smtp", svc.resolveProvider());
        assertEquals("owner@gmail.com", svc.resolveFromAddress("smtp"));
    }

    @Test
    @DisplayName("Explicit provider=none disables delivery even if API key is populated")
    void explicitNoneOverridesApiKey() {
        TransactionalEmailService svc = newService(null);
        ReflectionTestUtils.setField(svc, "provider", "none");
        ReflectionTestUtils.setField(svc, "resendApiKey", "re_test_12345");

        assertEquals("none", svc.resolveProvider());
    }
}
