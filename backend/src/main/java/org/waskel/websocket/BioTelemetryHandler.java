package org.waskel.websocket;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.context.annotation.Configuration;
import org.waskel.service.SpecimenCatalogService;
import org.waskel.model.Specimen;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
@Configuration @EnableWebSocket
public class BioTelemetryHandler extends TextWebSocketHandler implements WebSocketConfigurer {
 private final Map<WebSocketSession,Specimen> sessions=new ConcurrentHashMap<>();
 private final SpecimenCatalogService catalog;
 private final ObjectMapper json;
 public BioTelemetryHandler(SpecimenCatalogService service,ObjectMapper json){catalog=service;this.json=json;}
 public void registerWebSocketHandlers(WebSocketHandlerRegistry registry){registry.addHandler(this,"/ws/telemetry/*").setAllowedOrigins("http://localhost:4178","http://127.0.0.1:4178");}
 public void afterConnectionEstablished(WebSocketSession session)throws Exception{
 String path=session.getUri().getPath();
 try{sessions.put(session,catalog.get(path.substring(path.lastIndexOf('/')+1)));}
 catch(Exception e){session.close(CloseStatus.BAD_DATA);}
 }
 public void afterConnectionClosed(WebSocketSession session,CloseStatus status){sessions.remove(session);}
 @Scheduled(fixedDelay=250) public void broadcast(){
 double time=System.currentTimeMillis()/1000.;
 sessions.forEach((socket,s)->{
 try{
 double phase=Math.sin(time*.56),depth=s.depthM()*(.5+.38*Math.sin(time*.14));
 var frame=new LinkedHashMap<String,Object>();
 frame.put("simulated",true);frame.put("timestamp",time);frame.put("id",s.id());
 frame.put("bpm",s.bpm()==0?null:Math.round(s.bpm()*(1+.06*phase)));
 frame.put("depthM",depth);frame.put("pressureKPa",101.325+depth*10.055);
 frame.put("speedMps",s.speedMps()*(1+.18*phase));frame.put("powerW",s.watts()*(1+.14*phase));
 socket.sendMessage(new TextMessage(json.writeValueAsString(frame)));
 }catch(Exception ex){sessions.remove(socket);try{socket.close();}catch(Exception ignored){}}
 });
 }
}
