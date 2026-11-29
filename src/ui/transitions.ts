/**
 * Szenenwechsel im Look von Epoche 1 (Vorlage: art-probe/uebergang/demo.html).
 *
 *  Dorf → Mauer: Dorf zoomt heran, Kamerafahrt über das Panorama (Dorf links, Mauer rechts),
 *                Burgtor schlägt zu (Wackeln, Staub, „Zur Mauer!“), Tor öffnet zur Schlacht.
 *  Mauer → Dorf: Tor schlägt zu („Ins Dorf …“), öffnet auf die Fahrt zurück, Panorama blendet ins Dorf.
 *
 * Die Schritte überlappen, damit es keinen harten Schnitt gibt. Alles läuft über die
 * Web-Animations-API: Die Animationen enden sicher (Promise), auch wenn der Tab im Hintergrund ist.
 * „Bewegung reduzieren“ nutzt diese Datei nicht – dann bleibt es beim harten Schnitt (shell.ts).
 */
import gateUrl from '../assets/scenes/gate.png';
import panoUrl from '../assets/scenes/panorama.png';

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const anim = (el: Element, frames: Keyframe[], opt: KeyframeAnimationOptions) =>
  el.animate(frames, { fill: 'forwards', ...opt }).finished.then(() => undefined);

/** Ebenen einmalig anlegen (Panorama unter dem Tor, beide über allem anderen). */
function layers(): { pano: HTMLElement; img: HTMLImageElement; gate: HTMLElement; label: HTMLElement } {
  let pano = document.querySelector<HTMLElement>('#pano');
  if (!pano) {
    pano = document.createElement('div');
    pano.id = 'pano';
    pano.className = 'pano';
    pano.setAttribute('aria-hidden', 'true');
    pano.innerHTML = `<img src="${panoUrl}" alt="">`;
    const gate = document.createElement('div');
    gate.id = 'gate-hd';
    gate.className = 'gate-hd';
    gate.setAttribute('aria-hidden', 'true');
    gate.innerHTML = `<i class="wing l"></i><i class="wing r"></i><b class="gate-label"></b>`;
    gate.style.setProperty('--gate', `url('${gateUrl}')`);
    document.body.append(pano, gate);
  }
  return {
    pano,
    img: pano.querySelector('img')!,
    gate: document.querySelector<HTMLElement>('#gate-hd')!,
    label: document.querySelector<HTMLElement>('#gate-hd .gate-label')!,
  };
}

/** Kamerafahrt: dir 1 = nach rechts (zur Mauer), -1 = zurück. Promise endet mit der Fahrt. */
function panRide(dir: 1 | -1, ms: number, fadeIn = true): Promise<void> {
  const { pano, img } = layers();
  pano.style.display = 'block';
  const scale = 1.25;
  const w = (img.naturalWidth || 960) * (innerHeight / (img.naturalHeight || 540)) * scale;
  const maxX = Math.max(0, w - innerWidth);
  const [from, to] = dir > 0 ? [0, -maxX] : [-maxX, 0];
  // Hinter dem geschlossenen Tor sofort voll sichtbar, sonst blitzt beim Öffnen die alte Szene auf.
  if (fadeIn) void anim(pano, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
  else pano.style.opacity = '1';
  return anim(
    img,
    [
      { transform: `translateX(${from}px) scale(${scale})` },
      { transform: `translateX(${to}px) scale(${scale})` },
    ],
    { duration: ms, easing: 'cubic-bezier(.4,0,.25,1)' },
  );
}

async function hidePano(ms: number): Promise<void> {
  const { pano } = layers();
  if (ms > 0) await anim(pano, [{ opacity: 1 }, { opacity: 0 }], { duration: ms });
  pano.style.display = 'none';
  pano.getAnimations().forEach((a) => a.cancel());
}

/** Burgtor zu: Flügel fliegen herein, Aufprall mit Wackeln und Staub, dann der Text. */
async function gateClose(text: string): Promise<void> {
  const { gate, label } = layers();
  const [l, r] = [...gate.querySelectorAll('.wing')] as [Element, Element];
  label.textContent = text;
  gate.style.display = 'block';
  const slam = { duration: 520, easing: 'cubic-bezier(.55,0,1,.45)' };
  await Promise.all([
    anim(l, [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], slam),
    anim(r, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], slam),
  ]);
  void anim(
    gate,
    [0, -6, 5, -4, 3, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? 3 : -2}px)` })),
    { duration: 350, fill: 'none' },
  );
  // Staubwolke an der Fuge: kurzlebige Kästchen, die sich selbst wieder entfernen.
  for (let i = 0; i < 26; i++) {
    const d = document.createElement('i');
    d.className = 'dust';
    d.style.left = `${innerWidth / 2 + (Math.random() - 0.5) * 120}px`;
    gate.appendChild(d);
    const dx = (Math.random() - 0.5) * 260;
    void anim(
      d,
      [
        { opacity: 0.9, transform: 'translate(0,0) scale(1)' },
        { opacity: 0, transform: `translate(${dx}px, ${-40 - Math.random() * 120}px) scale(2.2)` },
      ],
      { duration: 700 + Math.random() * 400, easing: 'ease-out' },
    ).then(() => d.remove());
  }
  void anim(
    label,
    [
      { opacity: 0, transform: 'translate(-50%, -30%)' },
      { opacity: 1, transform: 'translate(-50%, -50%)' },
    ],
    { duration: 300 },
  );
  await wait(650);
}

/** Burgtor auf: Flügel schwingen nach außen. */
async function gateOpen(): Promise<void> {
  const { gate, label } = layers();
  const [l, r] = [...gate.querySelectorAll('.wing')] as [Element, Element];
  void anim(label, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
  const open = { duration: 600, easing: 'cubic-bezier(.2,.6,.3,1)' };
  await Promise.all([
    anim(l, [{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], open),
    anim(r, [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], open),
  ]);
  gate.style.display = 'none';
}

/** Szene verlassen (heranzoomen, abdunkeln) bzw. ankommen (herauszoomen, aufhellen). */
const leave = (el: HTMLElement) =>
  anim(
    el,
    [
      { transform: 'scale(1)', filter: 'brightness(1)' },
      { transform: 'scale(1.08)', filter: 'brightness(.5)' },
    ],
    { duration: 500, easing: 'ease-in' },
  );
const arrive = (el: HTMLElement) =>
  anim(
    el,
    [
      { transform: 'scale(1.07)', filter: 'brightness(.55)' },
      { transform: 'scale(1)', filter: 'brightness(1)' },
    ],
    { duration: 750, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'none' },
  );
const reset = (el: HTMLElement) => el.getAnimations().forEach((a) => a.cancel());

/**
 * Ganzer Wechsel. `swap` tauscht die Szene, während Tor oder Panorama sie verdecken.
 * Die Promise endet, wenn wieder alles bedienbar ist.
 */
export async function playSceneChange(
  to: 'battle' | 'village',
  text: string,
  swap: () => void,
): Promise<void> {
  const village = document.querySelector<HTMLElement>('#village')!;
  const arena = document.querySelector<HTMLElement>('#arena')!;
  if (to === 'battle') {
    void leave(village);
    const ride = panRide(1, 1900);
    await wait(1250); // Das Tor setzt schon ein, während die Fahrt ausläuft.
    await gateClose(text);
    await ride;
    await hidePano(0);
    reset(village);
    swap();
    void arrive(arena);
    await gateOpen();
  } else {
    await gateClose(text);
    swap();
    const ride = panRide(-1, 1700, false); // läuft hinter dem Tor an, sichtbar sobald es aufgeht
    await gateOpen();
    await wait(1000);
    void hidePano(520);
    void arrive(village);
    await ride;
  }
}
