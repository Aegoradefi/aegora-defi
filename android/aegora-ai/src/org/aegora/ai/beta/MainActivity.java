package org.aegora.ai.beta;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.view.Gravity;
import android.widget.*;
import org.json.*;
import javax.net.ssl.HttpsURLConnection;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
 private final int bg=0xFF080D20,panel=0xFF151C34,line=0xFF303B58,light=0xFFF6F3FF,muted=0xFFB9BED8,accent=0xFFD3C1FF,ink=0xFF201639;
 private LinearLayout page, thread;
 private ScrollView scroll;
 private EditText input;
 private TextView mode;
 private Button local, ai;
 private String sessionKey;
 private String pending;
 private static final String URL_GEMINI="https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent";
 private static final String NOTES="You are the Aegora beta information assistant. Reply in Korean unless asked otherwise. Never give investment recommendations, guarantee returns, infer that a payment route is active, request passwords/private keys, or direct users to an address. Aegora has informational ILO, AGR and USDR pages. This beta never executes transactions or charges AGR. If you don't know the current rules, direct the user to the official Aegora website and contracts. Be brief. General educational information only.";
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(bg);
  page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(dp(20),dp(20),dp(20),dp(30));scroll.addView(page);setContentView(scroll);
  LinearLayout bar=row();ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.logo);bar.addView(logo,new LinearLayout.LayoutParams(dp(36),dp(36)));
  TextView brand=text("aegora",24,light,true);brand.setPadding(dp(8),0,0,0);bar.addView(brand,new LinearLayout.LayoutParams(0,dp(46),1));brand.setGravity(17|3);
  Button key=button("Gemini 설정",false);bar.addView(key,new LinearLayout.LayoutParams(-2,dp(46)));key.setOnClickListener(v->settings());
  add(page,bar,0);add(page,text("Aegora AI  /  BETA 0.2.1",12,accent,true),20);
  add(page,text("아고라 이용 안내와 AI",30,light,true),6);
  add(page,text("인터넷 없이 매뉴얼을 읽고, 궁금한 점은 AI에게 물어보세요.",15,muted,false),10);
  LinearLayout sections=row();
  Button manualJump=button("이용 매뉴얼",true);
  Button aiJump=button("AI에게 질문",false);
  LinearLayout.LayoutParams navA=new LinearLayout.LayoutParams(0,dp(48),1);
  navA.rightMargin=dp(8);
  sections.addView(manualJump,navA);
  sections.addView(aiJump,new LinearLayout.LayoutParams(0,dp(48),1));
  add(page,sections,16);
  TextView manualHeader=text("이용 매뉴얼",23,light,true);
  add(page,manualHeader,22);
  add(page,text("읽을 항목을 선택하세요. 인터넷 연결 없이 열립니다.",13,muted,false),4);
  for(final String[] entry:AegoraGuide.MANUAL){
    Button chapter=button(entry[0],false);chapter.setGravity(Gravity.CENTER_VERTICAL|Gravity.START);
    add(page,chapter,6);
    chapter.setOnClickListener(v->new AlertDialog.Builder(this).setTitle(entry[0])
      .setMessage(entry[1]).setPositiveButton("닫기",null).show());
  }
  TextView aiHeader=text("AI에게 질문",23,light,true);
  add(page,aiHeader,26);
  add(page,text("기본 안내에서 검색하거나, Gemini를 연결해 요약·번역·질문을 요청할 수 있어요.",13,muted,false),4);
  mode=text("●  오프라인 기본 안내",13,accent,true);add(page,mode,8);
  manualJump.setOnClickListener(v->jumpTo(manualHeader));
  aiJump.setOnClickListener(v->jumpTo(aiHeader));
  thread=new LinearLayout(this);thread.setOrientation(LinearLayout.VERTICAL);add(page,thread,10);
  input=new EditText(this);input.setTextColor(light);input.setHintTextColor(muted);input.setHint("질문을 입력하세요");input.setSingleLine(false);input.setMinLines(2);
  input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(1000)});
  input.setPadding(dp(14),dp(10),dp(14),dp(10));input.setBackground(card(panel,line));input.setSaveEnabled(false);if(android.os.Build.VERSION.SDK_INT>=26)input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);add(page,input,8);
  local=button("기본 안내에서 찾기",true);add(page,local,8);local.setOnClickListener(v->{String q=getQuestion();if(q!=null)showAnswer(q,AegoraGuide.answer(q),"기본 안내");});
  ai=button("Gemini에 질문 보내기",false);add(page,ai,8);ai.setOnClickListener(v->ask());
  add(page,text("Gemini는 선택 기능이에요. 비밀번호, 복구 구문, 개인키, 지갑 주소를 질문에 넣지 마세요. 이 앱은 직접 서명·송금하거나 AGR을 차감하지 않아요.",12,muted,false),12);
  add(page,text("공식 자료 및 외부 지갑",18,light,true),24);
  Button docs=button("공식 백서 열기",false);add(page,docs,8);docs.setOnClickListener(v->open("https://aegora-defi.com/whitepapers/terms/"));
  Button site=button("아고라 홈페이지 열기",false);add(page,site,7);site.setOnClickListener(v->open("https://aegora-defi.com/"));
  Button dapp=button("TokenPocket에서 아고라 DApp 열기",false);
  add(page,dapp,7);dapp.setOnClickListener(v->chooseDapp());
  add(page,text("지갑이 필요할 때만 사용하세요. 지갑 개인키와 복구 구문은 앱에서 받거나 저장하지 않습니다.",12,muted,false),6);
 }
 private void jumpTo(View heading){scroll.post(()->scroll.smoothScrollTo(0,heading.getTop()));}
 private void chooseDapp(){
  final DappLauncher.Page[] pages=DappLauncher.Page.values();
  final String[] choices=new String[pages.length];
  for(int i=0;i<pages.length;i++)choices[i]=pages[i].label;
  new AlertDialog.Builder(this).setTitle("TokenPocket에서 열 페이지")
   .setItems(choices,(dialog,index)->openInTokenPocket(pages[index]))
   .setNegativeButton("취소",null).show();
 }
 private void openInTokenPocket(DappLauncher.Page chosen){
  Intent intent=new Intent(Intent.ACTION_VIEW,Uri.parse(DappLauncher.tokenPocketLink(chosen)));
  intent.addCategory(Intent.CATEGORY_BROWSABLE);
  intent.setPackage(DappLauncher.TOKENPOCKET_PACKAGE);
  try{startActivity(intent);}
  catch(ActivityNotFoundException|SecurityException unavailable){
    new AlertDialog.Builder(this).setTitle("TokenPocket을 열 수 없어요")
     .setMessage("TokenPocket이 설치되어 있는지 확인하세요. 일반 브라우저로 열면 페이지는 볼 수 있지만, 이 앱에서 지갑을 연결하거나 서명할 수는 없어요.")
     .setPositiveButton("일반 브라우저로 보기",(dialog,which)->open(chosen.url))
     .setNegativeButton("취소",null).show();
  }
 }
 private void settings(){
  EditText k=new EditText(this);k.setHint("Gemini API 키");k.setSingleLine(true);k.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);k.setSaveEnabled(false);if(android.os.Build.VERSION.SDK_INT>=26)k.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
  LinearLayout wrapper=new LinearLayout(this);wrapper.setOrientation(LinearLayout.VERTICAL);wrapper.setPadding(dp(20),dp(5),dp(20),0);wrapper.addView(k);
  AlertDialog d=new AlertDialog.Builder(this).setTitle("Gemini 테스트 연결")
   .setMessage("본인 API 키가 필요합니다. 키는 설정 파일에 저장하지 않으며 이 앱 화면을 닫으면 다시 입력해야 합니다. 전송을 확인한 질문과 키만 Google Gemini API에 전달됩니다. API 할당량과 과금은 키 소유 계정의 설정을 따릅니다.")
   .setView(wrapper).setNegativeButton("취소",null).setNeutralButton("연결 해제",(a,b)->{sessionKey=null;mode.setText("●  오프라인 기본 안내");})
   .setPositiveButton("사용",null).create();
  d.setOnShowListener(a->d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
   String x=k.getText().toString().trim();if(!x.matches("AIza[A-Za-z0-9_-]{20,100}")){k.setError("Gemini API 키 형식을 확인하세요.");return;}
   sessionKey=x;k.setText("");mode.setText("●  Gemini 준비 · 아직 전송 안 함");d.dismiss();
  })); d.show();
 }
 private void ask(){
   String q=getQuestion();if(q==null)return;if(sessionKey==null){settings();return;}
   if(q.matches("(?is).*(?:0x[0-9a-f]{40,}|AIza[0-9a-z_-]{20,}|개인키|복구\\s*구문|비밀번호|private\\s*key|seed\\s*phrase|mnemonic).*")){
      input.setError("개인키, 지갑 주소와 인증 정보는 전송할 수 없어요.");return;
   }
   new AlertDialog.Builder(this).setTitle("Google Gemini로 전송할까요?")
    .setMessage("입력한 질문만 Google Gemini API에 전송합니다. 개인정보를 포함하지 않았는지 확인하세요.")
    .setNegativeButton("취소",null).setPositiveButton("전송",(d,w)->send(q)).show();
 }
 private void send(String q){
   if(sessionKey==null||pending!=null)return;
   final String token=sessionKey; pending=q;
   ai.setEnabled(false);mode.setText("●  Gemini 응답 기다리는 중");
   new Thread(()->{
      String result;
      try{result=gemini(q,token);}catch(Exception ignored){result="Gemini에 연결하지 못했어요. 인터넷 연결, 키와 API 사용 가능 여부를 확인하거나 기본 안내를 이용하세요.";}
      final String shown=result;
      runOnUiThread(()->{if(isDestroyed()||isFinishing())return;pending=null;ai.setEnabled(true);mode.setText(sessionKey==null?"●  오프라인 기본 안내":"●  Gemini 테스트 연결");showAnswer(q,shown,"Gemini · 참고용");});
   },"aegora-gemini").start();
 }
 private String gemini(String q,String token)throws Exception{
  HttpsURLConnection c=(HttpsURLConnection)java.net.URI.create(URL_GEMINI).toURL().openConnection();
  c.setInstanceFollowRedirects(false);c.setConnectTimeout(8000);c.setReadTimeout(17000);c.setRequestMethod("POST");c.setDoOutput(true);
  c.setRequestProperty("Content-Type","application/json; charset=utf-8");c.setRequestProperty("x-goog-api-key",token);
  JSONObject p=new JSONObject().put("systemInstruction",new JSONObject().put("parts",parts(NOTES)))
    .put("contents",new JSONArray().put(new JSONObject().put("role","user").put("parts",parts(q))))
    .put("generationConfig",new JSONObject().put("maxOutputTokens",1024));
  byte[] raw=p.toString().getBytes(StandardCharsets.UTF_8);c.setFixedLengthStreamingMode(raw.length);
  try{
   try(OutputStream out=c.getOutputStream()){out.write(raw);}
   int status=c.getResponseCode();
   if(status==401||status==403)return "Gemini API 키에 권한이 없거나 키가 만료됐어요. 키 설정을 확인하세요.";
   if(status==429)return "Gemini API 사용 한도에 도달했어요. 할당량을 확인하거나 기본 안내를 이용하세요.";
   if(status!=200)return "Gemini 요청을 완료하지 못했어요. 잠시 후 다시 시도하세요.";
   ByteArrayOutputStream response=new ByteArrayOutputStream();
   try(InputStream in=c.getInputStream()){byte[] b=new byte[2048];for(int n;(n=in.read(b))!=-1;){if(response.size()+n>96*1024)throw new IOException();response.write(b,0,n);}}
   JSONArray a=new JSONObject(new String(response.toByteArray(),StandardCharsets.UTF_8)).optJSONArray("candidates");
   if(a==null||a.length()==0)return "Gemini가 답을 생성하지 못했어요. 질문을 바꿔 시도하세요.";
   JSONArray arr=a.getJSONObject(0).getJSONObject("content").getJSONArray("parts");StringBuilder answer=new StringBuilder();
   for(int i=0;i<arr.length();i++){JSONObject part=arr.getJSONObject(i);if(!part.optBoolean("thought"))answer.append(part.optString("text"));}
   if(answer.toString().trim().isEmpty())return "표시할 Gemini 응답이 없어요.";
   return answer.length()>5000?answer.substring(0,5000):answer.toString();
  }finally{c.disconnect();}
 }
 private JSONArray parts(String s)throws JSONException{return new JSONArray().put(new JSONObject().put("text",s));}
 private String getQuestion(){String q=input.getText().toString().trim();if(q.isEmpty()){input.setError("질문을 입력하세요.");return null;}return q;}
 private void showAnswer(String q,String answer,String source){
  thread.removeAllViews();LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setPadding(dp(15),dp(12),dp(15),dp(15));box.setBackground(card(panel,line));
  add(box,text(source,12,accent,true),0);add(box,text(q,15,light,true),6);add(box,text(answer,15,light,false),8);add(thread,box,0);
  input.clearFocus();scroll.post(()->scroll.smoothScrollTo(0,thread.getTop()));
 }
 private void open(String url){try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}catch(ActivityNotFoundException e){Toast.makeText(this,"브라우저가 필요해요.",Toast.LENGTH_SHORT).show();}}
 private LinearLayout row(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.HORIZONTAL);l.setGravity(16);return l;}
 private TextView text(String s,int sp,int color,boolean bold){TextView t=new TextView(this);t.setText(s);t.setTextSize(sp);t.setTextColor(color);if(bold)t.setTypeface(Typeface.DEFAULT,Typeface.BOLD);return t;}
 private Button button(String s,boolean primary){Button b=new Button(this);b.setAllCaps(false);b.setText(s);b.setTextSize(14);b.setMinHeight(dp(44));b.setTextColor(primary?ink:light);b.setPadding(dp(11),0,dp(11),0);
   b.setBackground(new android.graphics.drawable.RippleDrawable(ColorStateList.valueOf(0x26FFFFFF),card(primary?accent:panel,primary?accent:line),null));return b;}
 private GradientDrawable card(int c,int edge){GradientDrawable d=new GradientDrawable();d.setColor(c);d.setStroke(dp(1),edge);d.setCornerRadius(dp(13));return d;}
 private void add(LinearLayout layout,View view,int top){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=dp(top);layout.addView(view,p);}
 private int dp(int i){return Math.round(i*getResources().getDisplayMetrics().density);}
 @Override protected void onDestroy(){sessionKey=null;super.onDestroy();}
}
