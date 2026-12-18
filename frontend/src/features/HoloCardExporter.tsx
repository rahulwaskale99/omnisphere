export function HoloCardExporter(context: Record<string, any>) {
  const {
    dialog,
    base,
    st,
    current,
    requestedRef,
    layerNames,
    clamp,
    params,
    lesson,
    applyComparison,
    refreshLab,
    canvas,
    seq,
    measure,
    closeDrawer,
    modal,
    icon,
    esc,
    $,
    on,
    saveFile,
    copyHandler,
    frameRef,
    recRef,
  } = context;
  function sceneLink(embed = false) {
    const url = new URL(base);
    url.searchParams.set('species', current().id);
    url.searchParams.set('view', 'lab');
    url.searchParams.set('layer', String(Math.round(requestedRef())));
    for (const k of ['zoom', 'pitch', 'yaw']) url.searchParams.set(k, String(+st[k].toFixed(3)));
    for (const [k, n] of Object.entries(st.e)) url.searchParams.set(k, String(n));
    if (st.compare !== null) url.searchParams.set('ref', st.compare);
    if (st.sense) url.searchParams.set('sense', 'on');
    if (embed) url.searchParams.set('embed', '1');
    return url.href;
  }
  function restore() {
    if (!st.lab || lesson) return;
    const get = (k, f, a, b) =>
      params.has(k) && Number.isFinite(+params.get(k)) ? clamp(+params.get(k), a, b) : f;
    if (params.has('ref')) applyComparison(Math.round(get('ref', 0, 0, 2)));
    else st.sense = params.get('sense') === 'on';
    st.zoom = get('zoom', 1, 0.45, 4);
    st.pitch = get('pitch', st.pitch, -1.52, 1.52);
    st.yaw = get('yaw', st.yaw, -10000, 10000);
    st.e.temperature = get('temperature', st.e.temperature, -10, 45);
    st.e.oxygen = get('oxygen', st.e.oxygen, 15, 130);
    st.e.gravity = get('gravity', st.e.gravity, 0.1, 2);
    if (current().range) st.e.depth = get('depth', st.e.depth, 0, 600);
    if (params.has('embed')) document.body.classList.add('embed');
    refreshLab();
  }
  restore();
  function paintCard(surface) {
    const g = surface.getContext('2d'),
      w = surface.width,
      h = surface.height;
    const ratio = Math.min(w / canvas.width, h / canvas.height),
      cw = canvas.width * ratio,
      ch = canvas.height * ratio;
    g.fillStyle = '#06111c';
    g.fillRect(0, 0, w, h);
    g.drawImage(canvas, (w - cw) / 2, (h - ch) / 2, cw, ch);
    const fade = g.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, '#01111ef3');
    fade.addColorStop(0.29, '#01111e00');
    fade.addColorStop(0.65, '#01111e00');
    fade.addColorStop(1, '#010915fa');
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#58ffd380';
    g.lineWidth = 2;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#62f5d2';
    g.font = '500 20px Mono';
    g.fillText('OMNISPHERE    /    FIELD CARD    ' + seq(st.i), 55, 76);
    g.textAlign = 'right';
    g.fillText(layerNames(current())[Math.round(requestedRef())].toUpperCase(), w - 55, 76);
    g.textAlign = 'left';
    g.fillStyle = '#f7fbff';
    g.font = '600 54px Space';
    g.fillText(current().name, 55, h - 93);
    g.fillStyle = '#b7d1e3';
    g.font = '500 21px Mono';
    g.fillText(current().latin + '   /   ' + measure(current().size), 55, h - 54);
    g.textAlign = 'right';
    g.fillStyle = '#92ffe9';
    g.font = '600 25px Space';
    g.fillText('waskel_Ji', w - 55, h - 83);
    g.font = '400 17px Mono';
    g.fillText('omnisphere', w - 55, h - 54);
    g.textAlign = 'left';
    g.font = '500 16px Mono';
    const sample = window['OmniSphere'].snapshot().species[st.i];
    g.fillText('SIM  /  ' + (sample.bpm ?? '—') + ' BPM  /  ' + sample.speedMps + ' m/s', 55, 110);
  }
  function share() {
    closeDrawer();
    const link = sceneLink(),
      title = current().name + ' · OmniSphere';
    const supports =
      window.MediaRecorder &&
      MediaRecorder.isTypeSupported('video/webm') &&
      HTMLCanvasElement.prototype.captureStream;
    modal(
      'Capture  /  share',
      'Species field card',
      '<canvas id="postcard" width="1200" height="720"></canvas><div class="line"><button class="secondary" id="saveImg">' +
        icon('camera') +
        ' Save PNG</button>' +
        (supports ? '<button class="secondary" id="video">' + icon('play') + ' Record 4s WebM</button>' : '') +
        '</div><input id="url" aria-label="Interactive scene URL" readonly value="' +
        esc(link) +
        '"><div class="line"><button class="primary" id="copyUrl">' +
        icon('link') +
        'Copy link</button><button class="secondary" id="embed">' +
        icon('embed') +
        'Embed</button>' +
        (navigator.share ? '<button class="bare" id="native">' + icon('share') + 'Share</button>' : '') +
        '</div><p class="caption">The interactive link restores the species, camera, layer, environment and comparison. Custom code and motion timing stay local.</p>',
    );
    const surface = $('postcard');
    function live() {
      paintCard(surface);
      frameRef(requestAnimationFrame(live));
    }
    live();
    on('saveImg', () => surface.toBlob((blob) => saveFile(current().id + '-field-card.png', blob)));
    copyHandler('copyUrl', link);
    copyHandler(
      'embed',
      '<iframe title="' +
        title +
        '" src="' +
        sceneLink(true) +
        '" width="100%" height="600" allow="fullscreen" loading="lazy"></iframe>',
    );
    if ($('native')) on('native', () => navigator.share({ title, url: link }).catch(() => {}));
    if (supports)
      on('video', () => {
        const btn = $('video'),
          chunks = [],
          stream = surface.captureStream(30);
        const r = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 4500000 });
        recRef(r);
        r.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        r.onstop = () => {
          stream.getTracks().forEach((track) => track.stop());
          if (chunks.length && dialog.open && btn.isConnected)
            saveFile(current().id + '-field-card.webm', new Blob(chunks, { type: 'video/webm' }));
          btn.disabled = false;
          btn.textContent = 'Record 4s WebM';
        };
        r.start(250);
        btn.disabled = true;
        btn.textContent = 'Recording…';
        setTimeout(() => {
          if (r.state === 'recording') r.stop();
        }, 4100);
      });
  }
  on('share', share);
  if ('serviceWorker' in navigator && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        $('status').innerHTML = '<span class="dot"></span>Offline ready';
      })
      .catch(() => {});
  }

  return { sceneLink, share };
}
