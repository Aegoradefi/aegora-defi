package org.aegora.ai.beta;
public final class AegoraGuideTest {
 public static void main(String[] args) {
  if (AegoraGuide.MANUAL.length != 6) throw new AssertionError("manual chapters");
  String[] questions={"ILO가 뭔가요?","스왑은 어떻게 하나요?","AGR은 뭐예요?","스테이킹 어떻게 해요?","토큰포켓 지갑을 열고 싶어요","오프라인 사용","오늘 날씨"};
  String[] parts={"초기 유동성","수수료","기본 토큰","언스테이킹","TokenPocket","인터넷 없이","답을 찾지 못했어요"};
  for(int i=0;i<questions.length;i++){
   if(!AegoraGuide.answer(questions[i]).contains(parts[i])) throw new AssertionError(questions[i]);
  }
 }
}
