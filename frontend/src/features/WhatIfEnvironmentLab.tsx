export function WhatIfEnvironmentLab(context: Record<string, any>) {
  const {
    drawerRef,
    closeDrawer,
    current,
    drawerBox,
    st,
    simulate,
    elapsedRef,
    customRef,
    set,
    $,
    on,
    habitat,
  } = context;
  function envPanel() {
    if (drawerRef() === 'env') {
      closeDrawer();
      return;
    }
    const controls = [
      ['temperature', current().range ? 'Water temperature' : 'Temperature', -10, 45, 1, ' °C'],
      ['depth', 'Depth', 0, 600, 5, ' m'],
      ['gravity', 'Gravity', 0.1, 2, 0.1, ' g'],
      ['oxygen', 'Oxygen available', 15, 130, 1, '%'],
    ].filter(([id]) => id !== 'depth' || current().range);
    drawerBox(
      'env',
      'Environment · what if?',
      '<div class="envgrid">' +
        controls
          .map(
            ([id, name, min, max, step, unit]) =>
              '<label><span class="line">' +
              name +
              '<b id="' +
              id +
              'Out">' +
              st.e[id] +
              unit +
              '</b></span><input aria-label="' +
              name +
              '" id="' +
              id +
              '" type="range" min="' +
              min +
              '" max="' +
              max +
              '" step="' +
              step +
              '" value="' +
              st.e[id] +
              '"></label>',
          )
          .join('') +
        '</div><div class="line"><span class="caption" id="stress"></span><button class="bare" id="defaultEnv">Restore defaults</button></div>',
    );
    function report() {
      const r = simulate(current(), st.e, elapsedRef(), customRef());
      set(
        'stress',
        'Model · ' +
          (current().range ? Math.round(101 + st.e.depth * 10.05) + ' kPa · ' : '') +
          (current().range ? 'Buoyancy' : 'Lift') +
          ' index ' +
          (r.lift > 0 ? '+' : '') +
          r.lift +
          ' · ' +
          (r.condition > 74 ? 'Stable' : r.condition > 36 ? 'Stressed' : 'Critical'),
      );
    }
    for (const [id, , , , , unit] of controls)
      $(id).oninput = (e) => {
        st.e[id] = +e.target.value;
        set(id + 'Out', st.e[id] + unit);
        report();
      };
    report();
    on('defaultEnv', () => {
      st.e = habitat(current());
      closeDrawer();
      envPanel();
    });
  }
  on('env', envPanel);

  return { envPanel };
}
