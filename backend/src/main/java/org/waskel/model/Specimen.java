package org.waskel.model;
import java.util.*;
public record Specimen(String id,String name,String traits,double lengthM,int depthM,int bpm,double speedMps,double watts,
 Map<String,List<Double>> hotspots,Thresholds thresholds,List<String> foodWeb,Map<Integer,String> timeline) {
 public record Thresholds(double minC,double maxC,int minOxygenPercent){}
}
