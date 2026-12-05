package org.aegora.ai.beta;
import java.net.URI;
import java.net.URLDecoder;
public final class DappLauncherTest {
    public static void main(String[] args) throws Exception {
        String[] expected={
            "https://aegora-defi.com/dashboard/",
            "https://aegora-defi.com/ilo/"
        };
        int i=0;
        for(DappLauncher.Page page : DappLauncher.Page.values()){
            URI uri=URI.create(DappLauncher.tokenPocketLink(page));
            if (!"tpdapp".equals(uri.getScheme()) || !"open".equals(uri.getHost())) throw new AssertionError("intent not a DApp launch");
            if(!("params={\"url\":\""+expected[i++]+"\",\"source\":\"Aegora\"}").equals(URLDecoder.decode(uri.getRawQuery(),"UTF-8"))) throw new AssertionError("Unexpected payload");
        }
        if(i!=expected.length||!"vip.mytokenpocket".equals(DappLauncher.TOKENPOCKET_PACKAGE))throw new AssertionError("Unexpected external apps or pages");
        try{DappLauncher.tokenPocketLink(null);throw new AssertionError("Missing page accepted");}catch(IllegalArgumentException expectedFailure){}
        System.out.println("Two official URLs only; intents contain no signing, token, amount, callback or address fields.");
    }
}
