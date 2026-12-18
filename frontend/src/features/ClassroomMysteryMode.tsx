export function ClassroomMysteryMode(context: Record<string, any>) {
  const { panel, species, current, modal, icon, on, $, base, esc, copyHandler, params, select, mode, st, set } =
    context;
  const sampleOptions = () =>
    species
      .map(
        (s) =>
          '<option value="' + s.id + '" ' + (s === current() ? 'selected' : '') + '>' + s.name + '</option>',
      )
      .join('');
  function classroom() {
    modal(
      'Classroom  /  activity builder',
      'Create a challenge',
      '<p>Send a 3D puzzle to your students. They can rotate the model and check their answer without signing in.</p><label>Specimen<select id="classSpecies">' +
        sampleOptions() +
        '</select></label><label>Activity<select id="lesson"><option value="identity">Mystery specimen · hide all labels</option><option value="food">Food web · repair a missing feeding link</option></select></label><button class="primary" id="generate">' +
        icon('link') +
        'Create challenge</button><div class="stack" id="generated"></div>',
    );
    on('generate', () => {
      const id = species.findIndex((s) => s.id === $('classSpecies').value);
      const link = base + '?challenge=' + $('lesson').value + '&key=' + ((id * 37 + 14) % 101);
      $('generated').innerHTML =
        '<input readonly id="assignment" aria-label="Challenge URL" value="' +
        esc(link) +
        '"><div class="line"><a href="' +
        esc(link) +
        '" target="_blank">Preview ' +
        icon('up') +
        '</a><button class="secondary" id="copyClass">Copy link</button></div><span class="caption">Self-check exercise. Responses stay on the student’s device.</span>';
      copyHandler('copyClass', link);
    });
    for (const el of panel.querySelectorAll('select')) el.onchange = () => $('generated').replaceChildren();
  }
  on('classroom', classroom);
  const lesson = params.get('challenge');
  function challenge(i) {
    document.body.classList.add('challenge');
    select(i);
    mode(true);
    st.dive = 1;
    const bar = document.createElement('div');
    bar.id = 'challengebar';
    bar.className = 'glass';
    document.body.append(bar);
    const s = current(),
      food = lesson === 'food';
    const answers = food ? s.diet : [s.name, species[(i + 1) % 5].name, species[(i + 3) % 5].name];
    const shuffled = [...answers];
    for (let j = 2; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [shuffled[k], shuffled[j]] = [shuffled[j], shuffled[k]];
    }
    bar.innerHTML =
      '<div class="micro accent">' +
      (food ? 'Food web  /  ' + s.name : 'Mystery specimen') +
      '</div><p>' +
      (food ? s.clue : 'Drag to inspect the animal. Which species is it?') +
      '</p><div class="choices">' +
      shuffled.map((a) => '<button>' + a + '</button>').join('') +
      '</div><div class="caption" id="check">Choose one answer.</div>';
    for (const b of bar.querySelectorAll('button'))
      b.onclick = () => {
        if (b.textContent !== answers[0]) {
          b.disabled = true;
          set('check', 'Try again. Look at the body shape and habitat.');
          return;
        }
        bar.innerHTML =
          '<div class="micro accent">Correct · ' +
          answers[0] +
          '</div><p>' +
          s.fact +
          '</p><button class="primary" id="finish">Explore this species</button>';
        on('finish', () => {
          bar.remove();
          document.body.classList.remove('challenge');
          history.replaceState(null, '', base);
        });
      };
  }
  const challengeId = species.findIndex((s, i) => String((i * 37 + 14) % 101) === params.get('key'));
  if (['food', 'identity'].includes(lesson) && challengeId >= 0) challenge(challengeId);

  return { lesson, classroom };
}
