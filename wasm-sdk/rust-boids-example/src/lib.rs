//! One-dimensional schooling along a circular track. No imports or allocation.
use std::cell::RefCell;
const N:usize=24;
#[derive(Clone, Copy)]
struct Fish {x:f64, v:f64}
thread_local! { static SCHOOL: RefCell<[Fish;N]>=RefCell::new([Fish{x:0.,v:1.};N]); }
#[no_mangle]
pub extern "C" fn init(){
 SCHOOL.with(|s|for(i,f)in s.borrow_mut().iter_mut().enumerate(){
 f.x=(i as f64)*0.39; f.v=0.7+(i%5)as f64*0.16;
 })
}
#[no_mangle]
pub extern "C" fn tick(dt:f64,env:f64)->f64{
 let delta=dt.clamp(0.,0.25);
 SCHOOL.with(|s|{
 let old=*s.borrow();
 for(i,f)in s.borrow_mut().iter_mut().enumerate(){
 let mut force=0.;let mut neighbors=0.;
 for(j,g)in old.iter().enumerate(){
 if i==j{continue}
 let d=(g.x-f.x+5.).rem_euclid(10.)-5.;
 if d.abs()<1.8{force+=0.6*(g.v-f.v)+0.25*d-0.08*d/(0.005+d*d);neighbors+=1.;}
 }
 f.v=(f.v+delta*(force/(1.+neighbors)+env/100.-f.v)).clamp(0.3,1.8);
 f.x=(f.x+delta*f.v).rem_euclid(10.);
 }
 });getTelemetry()
}
#[no_mangle]
#[allow(non_snake_case)]
pub extern "C" fn getTelemetry()->f64{
 SCHOOL.with(|s|s.borrow().iter().map(|f|f.v).sum::<f64>()/N as f64)
}
