// Checks the widget rules without a phone. Copy this file and ../java/MedAllWidgetState.java (package uz.medall.app)
// into uz/medall/app/, then: javac -cp json.jar -d out uz/medall/app/*.java && java -cp out:json.jar uz.medall.app.T
package uz.medall.app;
import java.util.*;
public class T {
  static int fails=0;
  static void eq(String name, Object a, Object b){ if(!Objects.equals(a,b)){fails++; System.out.println("FAIL "+name+": "+a+" != "+b);} else System.out.println("ok "+name+" = "+a); }
  public static void main(String[] x){
    TimeZone tz = TimeZone.getTimeZone("Asia/Tashkent");
    Calendar c = Calendar.getInstance(tz); c.clear(); c.set(2026,11,17,21,30,0); long now=c.getTimeInMillis();
    long h=3600000L;
    String meds="[{\"k\":\"1@08:00\",\"t\":\"08:00\"},{\"k\":\"1@14:00\",\"t\":\"14:00\"},{\"k\":\"2@22:00\",\"t\":\"22:00\"},{\"k\":\"bad\",\"t\":\"25:00\"}]";
    String data="{\"signedIn\":true,\"score\":94,\"updatedAt\":"+(now-120000)+",\"meds\":"+meds+",\"appts\":["+(now-6*h)+","+(now+15*h)+","+(now+3*24*h)+"]}";
    MedAllWidgetState s=MedAllWidgetState.compute(data,"{}",now,tz);
    eq("next at 21:30", s.next.time, "22:00"); eq("today", s.nextToday, true); eq("overdue", s.nextOverdue, false); eq("score", s.score, 94);
    eq("doses", s.today.size(), 3); eq("todayVisit (15:30 passed)", s.todayVisit, null); eq("nextVisit", s.nextVisit, "Ertaga · 12:30"); eq("upcoming", s.upcoming.toString(), "[Ertaga · 12:30, 20-dek · 21:30]");
    eq("change at 22:00", MedAllWidgetState.clock(s.nextChangeAt,tz), "22:00");
    String taken=MedAllWidgetState.mark("{\"2026-12-01\":[\"x\"]}","2026-12-17","2026-12-10","2@22:00",true);
    eq("store", taken, "{\"2026-12-17\":[\"2@22:00\"]}");
    s=MedAllWidgetState.compute(data,taken,now,tz);
    eq("after Ichdim -> tomorrow", s.next.time+" "+s.nextToday, "08:00 false"); eq("takenCount", s.takenCount, 1);
    eq("unmark", MedAllWidgetState.mark(taken,"2026-12-17","2026-12-10","2@22:00",false), "{\"2026-12-17\":[]}");
    s=MedAllWidgetState.compute(data,"{}",now-6*h,tz); // 15:30
    eq("15:30 overdue 14:00", s.next.time+" "+s.nextOverdue, "14:00 true"); eq("today visit", s.todayVisit, "15:30");
    eq("change at 16:30", MedAllWidgetState.clock(s.nextChangeAt,tz), "16:30");
    s=MedAllWidgetState.compute(data,"{}",now-4*h,tz); // 17:30: 14:00 expired
    eq("17:30 skips missed", s.next.time, "22:00"); eq("visit gone after 1h", s.todayVisit, null);
    s=MedAllWidgetState.compute(data,"{}",now+3*h,tz); // 00:30 next day
    eq("new day", s.next.time+" "+s.nextToday+" "+s.nextOverdue, "08:00 true false"); eq("today visit next day", s.todayVisit, "12:30");
    s=MedAllWidgetState.compute("{\"signedIn\":false}","{}",now,tz); eq("signed out", s.ready+" "+s.hasData, "false true");
    s=MedAllWidgetState.compute("","{}",now,tz); eq("no data", s.ready+" "+s.hasData, "false false");
    s=MedAllWidgetState.compute("{\"signedIn\":true,\"score\":null,\"meds\":[],\"appts\":[]}","garbage",now,tz); eq("empty", s.ready+" "+s.score+" "+s.next+" "+s.todayVisit, "true -1 null null");
    System.exit(fails);
  }
}
