;; Return a multiplier for the movement cycle. The host clamps it to [0.25, 2].
(module
 (func (export "tick") (param $seconds f64) (param $temperature f64) (param $oxygen f64) (result f64)
   local.get $seconds f64.floor i32.trunc_sat_f64_u i32.const 6 i32.rem_u i32.const 2 i32.lt_u
   if (result f64) f64.const 1.85 else f64.const 0.72 end
   local.get $oxygen f64.const 100 f64.div f64.mul))
