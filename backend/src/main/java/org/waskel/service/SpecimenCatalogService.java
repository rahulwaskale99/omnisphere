package org.waskel.service;
import org.waskel.model.Specimen;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import java.util.regex.*;
@Service
public class SpecimenCatalogService {
 private static Specimen entry(String id,String name,String tags,double length,int depth,int bpm,double speed,double power,double min,double max,int oxygen,String food,String landmark,List<Double> xyz,Map<Integer,String> events){
 return new Specimen(id,name,tags,length,depth,bpm,speed,power,Map.of(landmark,xyz),new Specimen.Thresholds(min,max,oxygen),List.of(food.split(",")),events);
 }
 private final List<Specimen> all=List.of(
 entry("whale","Blue Whale","marine ocean mammal",26,300,11,2.5,40000,1,28,60,"Krill","heart",List.of(-1.69,-.19,.37),Map.of(2019,"First direct heartbeat study published")),
 entry("shark","Great White Shark","marine ocean fish",5,500,38,3,1250,7,27,60,"Seals,Fish","snout",List.of(-4.6,.1,.0),Map.of()),
 entry("falcon","Peregrine Falcon","bird cliffs",.45,0,265,16,27,-10,35,65,"Pigeons","brain",List.of(-3.61,.3,.0),Map.of()),
 entry("bee","Honeybee","pollinator insect",.014,0,145,5,.066,8,40,65,"Nectar,Pollen","dorsal vessel",List.of(1.9,.65,.04),Map.of()),
 entry("bear","Tardigrade","water bear microfauna",.0006,0,0,.00012,0,0,32,35,"Rotifers","gut",List.of(.52,-.04,.17),Map.of()),
 entry("rex","Tyrannosaurus rex","dinosaur era: cretaceous",12,0,36,4,6000,4,37,65,"Triceratops","jaw",List.of(-4.5,1.,.0),Map.of(-66000000,"End of Cretaceous")),
 entry("sequoia","Giant Sequoia","forest tree",85,0,0,0,0,-15,33,65,"Sunlight,Water","heartwood",List.of(.0,.45,.0),Map.of(-500,"Model germination",79,"Vesuvius eruption",1440,"European movable type",1969,"Moon landing",2026,"Model canopy")),
 // Illustrative motion and telemetry presets for the Worlds gallery.
 entry("tiger","Bengal tiger","big cat panthera tigris forest stripes",2.9,0,70,1.5,420,3,38,70,"Deer","nose",List.of(-2.5,0.5,1.5),Map.of()),
 entry("lion","African lion","big cat panthera leo savanna mane",3,0,65,1.5,400,7,40,70,"Zebra","nose",List.of(-2.5,0.5,1.5),Map.of()),
 entry("squid","Vampire squid","deep sea marine ocean bioluminescent alien cephalopod",.25,900,24,.1,.1,2,12,4,"Marine snow","mantle",List.of(.0,.7,.0),Map.of()),
 entry("angler","Black seadevil","deep sea marine ocean bioluminescent alien anglerfish",.15,1200,32,.11,.2,2,11,18,"Fish","lure",List.of(.0,1.65,2.17),Map.of()),
 entry("comb","Bloody-belly comb jelly","deep sea marine ocean alien ctenophore rainbow",.14,1100,0,.05,.01,2,12,18,"Zooplankton","comb row",List.of(.0,.0,1.47),Map.of()),
 entry("jelly","Crown jelly","marine ocean bioluminescent",.3,3000,0,.08,.02,1,12,25,"Zooplankton","bell",List.of(.0,1.,.0),Map.of()));
 public Specimen get(String id){return all.stream().filter(s->s.id().equals(id)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));}
 private boolean term(Specimen s,String raw){
 String q=raw.trim();Matcher m=Pattern.compile("(size|length|depth) *([<>]=?|=) *([0-9]+(?:[.][0-9]+)?) *(mm|cm|m)?").matcher(q);
 if(!m.matches())return (s.id()+" "+s.name()+" "+s.traits()).toLowerCase(Locale.ROOT).contains(q);
 double a=m.group(1).equals("depth")?s.depthM():s.lengthM(),b=Double.parseDouble(m.group(3))*("cm".equals(m.group(4))?.01:"mm".equals(m.group(4))?.001:1);
 return switch(m.group(2)){case ">"->a>b;case "<"->a<b;case ">="->a>=b;case "<="->a<=b;default->a==b;};
 }
 public List<Specimen> search(String q){
 String[] terms=q.toLowerCase(Locale.ROOT).replace("show:","").replace("compare:","").replace(" speed","").split(" +vs +");
 return all.stream().filter(s->Arrays.stream(terms).anyMatch(t->Arrays.stream(t.split(" +and +")).allMatch(k->term(s,k)))).toList();
 }
 public int key(String id){int i=all.indexOf(get(id));if(i>=5)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);return (i*37+14)%101;}
}
