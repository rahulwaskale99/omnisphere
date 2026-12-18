package org.waskel.controller;
import org.springframework.web.bind.annotation.*;
import org.waskel.service.SpecimenCatalogService;
import org.waskel.model.Specimen;
import java.util.*;
import jakarta.validation.constraints.*;
import jakarta.validation.Valid;
@RestController @RequestMapping("/api")
public class SpecimenController {
 private final SpecimenCatalogService db;
 public SpecimenController(SpecimenCatalogService db){this.db=db;}
 @GetMapping("/specimens") public List<Specimen> list(@RequestParam(defaultValue="") @Size(max=180) String query){return db.search(query);}
 @GetMapping("/specimens/{id}") public Specimen single(@PathVariable String id){return db.get(id);}
 @GetMapping("/specimens/{id}/timeline") public Map<Integer,String> timeline(@PathVariable String id){return new TreeMap<>(single(id).timeline());}
 public record Challenge(@NotBlank String id,@NotNull @Pattern(regexp="food|identity") String mode){}
 @PostMapping("/challenges") public Map<String,String> challenge(@Valid @RequestBody Challenge req){return Map.of("url","?challenge="+req.mode()+"&key="+db.key(req.id()));}
}
