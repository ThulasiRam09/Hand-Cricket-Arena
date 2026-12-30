package com.handcricket.arena.email;

import org.springframework.stereotype.Component;

/**
 * Branded HTML email templates using the HandCricket Arena Orange, White & Cyan identity.
 */
@Component
public class EmailTemplateBuilder {

    private String wrapLayout(String badge, String heading, String bodyHtml, String ctaLabel, String ctaUrl, String footerNote) {
        String safeCta = (ctaLabel != null && ctaUrl != null)
                ? "<div style=\"margin:28px 0;\"><a href=\"" + escape(ctaUrl) + "\" style=\"display:inline-block;background:linear-gradient(135deg,#FF7A1A,#F05A00);color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none;padding:14px 30px;border-radius:12px;\">" + escape(ctaLabel) + "</a></div>"
                : "";
        return """
                <!DOCTYPE html>
                <html lang="en">
                <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
                <body style="margin:0;padding:24px;background-color:#F6F8FA;font-family:'Segoe UI',Inter,Arial,sans-serif;color:#17212B;">
                  <div style="max-width:580px;margin:0 auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 12px 32px rgba(16,24,32,0.08);">
                    <div style="background:linear-gradient(135deg,#101820 0%%,#17212B 100%%);padding:28px 32px;border-bottom:4px solid #FF7A1A;">
                      <div style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(0,207,234,0.16);border:1px solid rgba(0,207,234,0.45);color:#00CFEA;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">%s</div>
                      <h1 style="margin:14px 0 4px;font-size:24px;font-weight:800;color:#FFFFFF;">HandCricket <span style="color:#FF7A1A;">Arena</span></h1>
                      <p style="margin:0;font-size:12px;color:#94A3B8;">Every Number Has a Story. Every Match Is a Battle.</p>
                    </div>
                    <div style="padding:32px;">
                      <h2 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#17212B;">%s</h2>
                      <div style="font-size:14px;line-height:1.65;color:#475569;">%s</div>
                      %s
                      <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #E2E8F0;font-size:12px;color:#697586;">%s</p>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(escape(badge), escape(heading), bodyHtml, safeCta, escape(footerNote));
    }

    public String welcome(String displayName, String frontendUrl) {
        String body = "<p>Hi <strong>" + escape(displayName) + "</strong>,</p>" +
                "<p>Your cricket journey starts now. Challenge our adaptive probabilistic AI, create private rooms with friends, and compete across live leaderboards.</p>" +
                "<div style=\"background:#F6F8FA;border-left:4px solid #00CFEA;padding:14px 16px;border-radius:8px;margin-top:16px;\">" +
                "<strong style=\"color:#17212B;\">Quick Rules:</strong> Pick 1–10 each ball. Same number = Wicket. Different number = Batter scores their pick!</div>";
        return wrapLayout("Welcome Pass", "Welcome to HandCricket Arena!", body, "Launch Arena", frontendUrl + "/dashboard", "You are receiving this email because you registered at HandCricket Arena.");
    }

    public String signInAlert(String displayName, String methodLabel, String frontendUrl) {
        String body = "<p>Hi <strong>" + escape(displayName) + "</strong>,</p>" +
                "<p>You just signed in to HandCricket Arena using <strong>" + escape(methodLabel) + "</strong>.</p>" +
                "<p style=\"font-size:12px;color:#697586;\">If this wasn't you, please review your connected accounts and update your password in Settings.</p>";
        return wrapLayout("Sign-In Confirmation", "Welcome Back to the Pitch!", body, "Open Dashboard", frontendUrl + "/dashboard", "You can manage email notifications anytime in Settings.");
    }

    public String verification(String displayName, String verifyUrl) {
        String body = "<p>Hi <strong>" + escape(displayName) + "</strong>,</p>" +
                "<p>Please verify your email address to activate your HandCricket Arena account and start playing.</p>" +
                "<p style=\"font-size:12px;color:#697586;\">This verification link expires in 24 hours. If you did not create this account, you can safely ignore this email.</p>";
        return wrapLayout("Verify Email", "Confirm Your Email Address", body, "Verify My Email", verifyUrl, "For your security, never share this verification link with anyone.");
    }

    public String passwordReset(String displayName, String resetUrl) {
        String body = "<p>Hi <strong>" + escape(displayName) + "</strong>,</p>" +
                "<p>We received a request to reset your HandCricket Arena password. Click the button below to choose a new password.</p>" +
                "<p style=\"font-size:12px;color:#697586;\">This link expires in 30 minutes and can only be used once. If you did not request a reset, no changes were made to your account.</p>";
        return wrapLayout("Password Recovery", "Reset Your Password", body, "Reset Password", resetUrl, "HandCricket Arena Security Team");
    }

    public String invite(String recipientName, String senderName, String roomCode, String joinUrl) {
        String body = "<p>Hi <strong>" + escape(recipientName) + "</strong>,</p>" +
                "<p><strong>" + escape(senderName) + "</strong> invited you to a live multiplayer match in HandCricket Arena!</p>" +
                "<p style=\"font-size:16px;font-weight:800;color:#FF7A1A;\">Room Code: " + escape(roomCode) + "</p>";
        return wrapLayout("Match Invite", "You've Been Challenged!", body, "Join Match Room", joinUrl, "Manage email preferences anytime in Settings.");
    }

    public String friendRequest(String recipientName, String senderName, String friendsUrl) {
        String body = "<p>Hi <strong>" + escape(recipientName) + "</strong>,</p>" +
                "<p><strong>" + escape(senderName) + "</strong> sent you a friend request on HandCricket Arena.</p>";
        return wrapLayout("Friends Arena", "New Friend Request", body, "View Request", friendsUrl, "Manage email preferences anytime in Settings.");
    }

    public String securityAlert(String displayName, String eventDescription, String settingsUrl) {
        String body = "<p>Hi <strong>" + escape(displayName) + "</strong>,</p>" +
                "<p>A security change was just made to your HandCricket Arena account:</p>" +
                "<div style=\"background:#FFF7ED;border-left:4px solid #FF7A1A;padding:12px 16px;border-radius:8px;color:#17212B;font-weight:600;\">" + escape(eventDescription) + "</div>" +
                "<p style=\"font-size:12px;color:#697586;margin-top:14px;\">If this wasn't you, please reset your password immediately.</p>";
        return wrapLayout("Security Alert", "Account Security Update", body, "Review Settings", settingsUrl, "HandCricket Arena Account Security");
    }

    private String escape(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
