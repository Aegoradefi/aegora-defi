package org.aegora.ai.beta;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;

/** Navigation only: never supplies transaction data, callbacks, wallet addresses or credentials. */
final class DappLauncher {
    static final String TOKENPOCKET_PACKAGE = "vip.mytokenpocket";
    enum Page {
        DASHBOARD("아고라 대시보드", "https://aegora-defi.com/dashboard/"),
        ILO("ILO 안내", "https://aegora-defi.com/ilo/");
        final String label;
        final String url;
        Page(String label, String url) { this.label = label; this.url = url; }
    }
    private DappLauncher() {}

    static String tokenPocketLink(Page page) {
        if (page == null) throw new IllegalArgumentException("A fixed Aegora page is required.");
        String payload = "{\"url\":\"" + page.url + "\",\"source\":\"Aegora\"}";
        try {
            return "tpdapp://open?params=" + URLEncoder.encode(payload, "UTF-8");
        } catch (UnsupportedEncodingException impossible) {
            throw new AssertionError(impossible);
        }
    }
}
