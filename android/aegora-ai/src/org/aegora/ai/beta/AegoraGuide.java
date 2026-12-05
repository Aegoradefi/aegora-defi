package org.aegora.ai.beta;
import java.util.Locale;
final class AegoraGuide {
 static final String[][] FAQ={
  {"ILO 참여","ILO는 초기 유동성 모집을 뜻해요. 지원 네트워크와 납입 가능 여부는 공식 ILO 화면에서 확인하세요. 계약 주소와 상태를 확인하기 전에는 어떤 주소에도 송금하지 마세요."},
  {"AGR · USDR","AGR은 아고라 프로토콜의 기본 토큰이에요. USDR은 담보 상환에 쓰이는 단위로 설계됐어요. 발행·상환 가능 여부와 조건은 현재 연결된 계약을 기준으로 확인해야 해요."},
  {"출금 · 수수료","출금 조건은 자산, 네트워크, 적용 중인 계약에 따라 달라요. 수수료, 받을 자산과 금액, 이용 가능 상태를 실제 화면에서 확인하세요. 앱은 출금하거나 거래에 서명하지 않아요."},
  {"위험 확인","원금과 수익은 보장되지 않아요. 자산 가격, 유동성, 스마트계약과 네트워크 상황에 따라 손실이 생기거나 자산 이동이 지연될 수 있어요."},
  {"AI 사용","기본 안내는 기기에서 동작합니다. Gemini는 본인 API 키를 넣고 'Gemini로 질문 보내기'를 선택한 경우에만 사용돼요. AGR 차감은 이 베타에 연결하지 않았어요."}
 };
 static String answer(String question) {
  String q=question.toLowerCase(Locale.ROOT);
  if(q.contains("증가")||q.contains("수익")||q.contains("원금")||q.contains("수익률")||q.contains("위험")||q.contains("보장"))return FAQ[3][1];
  if(q.contains("출금")||q.contains("수수료")||q.contains("스왑"))return FAQ[2][1];
  if(q.contains("ilo")||q.contains("모집")||q.contains("참여"))return FAQ[0][1];
  if(q.contains("agr")||q.contains("usdr")||q.contains("토큰"))return FAQ[1][1];
  if(q.contains("gemini")||q.contains("제미나이")||q.contains("ai"))return FAQ[4][1];
  return "기본 안내에서 이 질문의 답을 찾지 못했어요. 위 주제 중 하나를 선택하거나, 선택적으로 Gemini를 연결해 질문해 보세요.";
 }
}
