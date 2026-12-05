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
public final class MainActivity extends Activity {
 private final int bg=0xFF080D20,panel=0xFF151C34,line=0xFF303B58,light=0xFFF6F3FF,muted=0xFFB9BED8,accent=0xFFD3C1FF,ink=0xFF201639;
 private LinearLayout page, thread;
 private ScrollView scroll;
 private EditText input;
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(bg);
  page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(dp(20),dp(20),dp(20),dp(30));scroll.addView(page);setContentView(scroll);
  LinearLayout bar=row();ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.logo);bar.addView(logo,new LinearLayout.LayoutParams(dp(36),dp(36)));
  TextView brand=text("aegora",24,light,true);brand.setPadding(dp(8),0,0,0);bar.addView(brand,new LinearLayout.LayoutParams(0,dp(46),1));brand.setGravity(17|3);
  add(page,bar,0);add(page,text("Aegora AI  /  BETA 0.2.3",12,accent,true),20);
  add(page,text("아고라 이용 안내",30,light,true),6);
  add(page,text("매뉴얼을 읽고, 궁금한 점은 앱에서 바로 찾아보세요.",15,muted,false),10);
  LinearLayout sections=row();
  Button manualJump=button("이용 매뉴얼",true);
  Button aiJump=button("아고라에 질문하기",false);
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
  TextView aiHeader=text("아고라에 질문하기",23,light,true);
  add(page,aiHeader,26);
  add(page,text("ILO, 스테이킹, 스왑 등 기본 안내에서 답을 찾아줘요. 질문은 외부로 보내지 않아요.",13,muted,false),4);
  manualJump.setOnClickListener(v->jumpTo(manualHeader));
  aiJump.setOnClickListener(v->jumpTo(aiHeader));
  thread=new LinearLayout(this);thread.setOrientation(LinearLayout.VERTICAL);add(page,thread,10);
  input=new EditText(this);input.setTextColor(light);input.setHintTextColor(muted);input.setHint("질문을 입력하세요");input.setSingleLine(false);input.setMinLines(2);
  input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(1000)});
  input.setPadding(dp(14),dp(10),dp(14),dp(10));input.setBackground(card(panel,line));input.setSaveEnabled(false);if(android.os.Build.VERSION.SDK_INT>=26)input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);add(page,input,8);
  Button local=button("답변 보기",true);add(page,local,8);local.setOnClickListener(v->{String q=getQuestion();if(q!=null)showAnswer(q,AegoraGuide.answer(q),"매뉴얼 기반 답변");});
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
}
