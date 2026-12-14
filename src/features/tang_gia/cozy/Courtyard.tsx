import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { paper, glint, gold } from '../illustrated/brush';
import {
  PawPrint,
  X,
  Camera as CameraIcon,
  Heart,
  Footprints,
  Hand,
  Home,
  Shirt,
  Eye,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Check,
} from 'lucide-react';
import {
  accessories,
  accessoryCost,
  affection,
  available,
  bond,
  breeds,
  games,
  hairStyles,
  hats,
  levels,
  memories,
  outdoor,
  outfits,
  qualityNames,
  restoreLife,
  skinColors,
  type Change,
  type CompanionPort,
  type Life,
  type Panel,
  type Tool,
  type Camera,
} from './companions';
import { person, companion } from '../illustrated/characters';
import { Stamp } from '../illustrated/Stamp';
import { seasons } from '../illustrated/orchard';
import { soundManager } from '../../../game/audio';
import { FARM_RELEASE } from '../farmReleaseNotes';
import './courtyard.css';

export const YardContext = createContext<{
  life?: Life;
  apply: (c: Change) => void;
  rank: number;
  name: string;
  title: string;
}>({ rank: 0, title: '', name: '', apply: () => {} });
const fallback = restoreLife();
export function useCourtyard(blocked: boolean, clear: () => void, sound: boolean) {
  const { life = fallback, apply, rank, name } = useContext(YardContext);
  const [mode, setMode] = useState<Camera>('farm'),
    [panel, show] = useState<Panel>(null);
  const [selected, select] = useState(0),
    [hidden, hide] = useState(false),
    [run, setRun] = useState(false);
  const [placing, place] = useState<Tool>(),
    [notice, status] = useState('');
  const stick = useRef({ x: 0, y: 0 }).current;
  const command = useRef<CompanionPort['command']>(undefined),
    seq = useRef(0);
  const [serial, notify] = useState(0);
  const [callEveryone, groupCall] = useState(false);
  const reset = () => {
    stick.x = stick.y = 0;
    place(undefined);
    hide(false);
    show(null);
  };
  const exitView = () => {
    reset();
    setMode('farm');
  };
  function open(next: Panel, id?: number) {
    reset();
    if (next) clear();
    if (id !== undefined) select(id);
    else if (next === 'pets' && !life.pets.some((p) => p.id === selected) && life.pets.length)
      select(life.pets[0].id);
    show(next);
  }
  function action(tool: Tool, id: number, point?: { x: number; z: number }) {
    if (id >= 0) select(id);
    place(undefined);
    command.current = { tool, id, point, nonce: ++seq.current };
    notify(seq.current);
    if (tool === 'call' && sound) soundManager.playPetWhistle();
    if (mode !== 'walk' && id >= 0) setMode('pet');
    const friend = life.pets.find((p) => p.id === id);
    if (tool === 'call') status(friend ? friend.name + ' ơi, lại đây!' : 'Các bạn ơi, lại đây!');
    else if (friend) status('Đến chơi với ' + friend.name + '…');
    show(null);
  }
  useEffect(() => {
    if (!notice) return;
    const tid = setTimeout(() => status(''), 3100);
    return () => clearTimeout(tid);
  }, [notice]);
  useEffect(() => {
    if (blocked) exitView();
  }, [blocked]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (panel) reset();
        else exitView();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [panel]);
  useEffect(() => {
    if (!panel && mode === 'pet' && !outdoor(life).some((p) => p.id === selected)) setMode('farm');
  }, [life, mode, panel, selected]);
  useEffect(() => {
    if (mode !== 'walk' || panel || hidden || blocked) return;
    const held = new Set<string>();
    const keys: Record<string, [number, number]> = {
      KeyW: [0, -1],
      KeyS: [0, 1],
      KeyA: [-1, 0],
      KeyD: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    function key(e: KeyboardEvent) {
      if (!(e.code in keys) || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (e.type === 'keydown') held.add(e.code);
      else held.delete(e.code);
      let x = 0,
        y = 0;
      for (const code of held) {
        x += keys[code][0];
        y += keys[code][1];
      }
      const length = Math.max(1, Math.hypot(x, y));
      stick.x = x / length;
      stick.y = y / length;
    }
    const clearKeys = () => {
      held.clear();
      stick.x = stick.y = 0;
    };
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', clearKeys);
    return () => {
      clearKeys();
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      window.removeEventListener('blur', clearKeys);
    };
  }, [mode, panel, hidden, blocked, stick]);
  const port: CompanionPort = {
    mode,
    selected,
    panel,
    stick,
    run,
    hidden,
    placing,
    callEveryone,
    command: serial ? command.current : undefined,
    setMode,
    apply,
    open,
    life,
    rank,
    heroName: name,
    sound,
    action,
    exitView,
    status,
  };
  return { port, notice, setRun, place, hide, groupCall };
}
type Yard = ReturnType<typeof useCourtyard>;

function Portrait({
  port,
  hero,
  season,
  reduced,
}: {
  port: CompanionPort;
  hero: boolean;
  season: string;
  reduced: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { life, rank, selected } = port,
    gear = life.pets.find((p) => p.id === selected)?.accessory ?? 0;
  const look = JSON.stringify(life.look);
  useEffect(() => {
    const el = ref.current!;
    const b = paper(1, 1),
      c = b.c,
      canvas = c.canvas;
    el.appendChild(canvas);
    let width = 1,
      height = 1,
      last = -100,
      frame = 0,
      dir = 0,
      start: number | null = null,
      angle = 0;
    const resize = () => {
      width = el.clientWidth || 1;
      height = el.clientHeight || 1;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.lineJoin = 'round';
      c.lineCap = 'round';
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    canvas.onpointerdown = (e) => {
      start = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (start === null) return;
      dir += (e.clientX - start) * 0.026;
      start = e.clientX;
    };
    canvas.onpointercancel = canvas.onpointerup = () => {
      start = null;
    };
    const draw = (ms: number) => {
      frame = requestAnimationFrame(draw);
      if (document.hidden || ms - last < 32) return;
      last = ms;
      angle += reduced ? dir - angle : (dir - angle) * 0.43;
      const t = reduced ? 0 : ms / 1000;
      const palette = seasons[season as keyof typeof seasons] ?? seasons.spring;
      b.box(0, 0, width, height, 0, b.wash(0, height, '#8acddf', '#ffedbf', palette.grass));
      b.oval(width * 0.72, height * 0.25, height * 0.135, height * 0.135, '#fff9d8');
      for (let j = 0; j < 6; j++)
        b.oval(
          (j * width) / 5,
          height * 0.81,
          width * 0.31,
          height * (0.27 + 0.07 * Math.sin(j)),
          j % 2 ? palette.patch : palette.mid,
        );
      b.oval(width / 2, height, width * 0.81, height * 0.33, palette.grass);
      for (let i = 0; i < 38; i++) {
        const x = (i * 137) % width,
          y = height * (0.75 + (i % 11) * 0.024);
        if (Math.abs(x - width / 2) < height * 0.29) continue;
        b.leaf(x, y, 5, 9, Math.sin(i), palette.mid, false);
        if (i % 3 === 0) b.flower(x, y - 6, 3.4, i % 2 ? glint : gold);
      }
      const scale = Math.min(height / (hero ? 87 : 63), width / (hero ? 95 : 82));
      b.at(
        width / 2,
        height * 0.88,
        () => {
          const m = { angle, pose: 'idle', speed: 0, happy: true };
          b.shade(0, 0, 19, 4);
          if (hero) person(b, life.look, rank, false, t, m);
          else companion(b, selected, gear, season, t, m);
        },
        scale,
      );
    };
    draw(0);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      canvas.remove();
    };
  }, [rank, selected, gear, hero, look, season, reduced]);
  return (
    <div className="ql-portrait" ref={ref} aria-label="Vuốt ngang để đổi hướng nhìn">
      <span>↔ Đổi hướng</span>
    </div>
  );
}
function Pad({ p }: { p: CompanionPort }) {
  const dot = useRef<HTMLSpanElement>(null);
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - box.left - box.width / 2) / 33,
      y = (e.clientY - box.top - box.height / 2) / 33;
    const len = Math.max(1, Math.hypot(x, y));
    x /= len;
    y /= len;
    p.stick.x = x;
    p.stick.y = y;
    dot.current!.style.transform = 'translate(' + x * 31 + 'px,' + y * 31 + 'px)';
  }
  function up() {
    p.stick.x = p.stick.y = 0;
    if (dot.current) dot.current.style.transform = 'none';
  }
  useEffect(() => {
    window.addEventListener('blur', up);
    return () => {
      up();
      window.removeEventListener('blur', up);
    };
  }, []);
  return (
    <div
      className="ql-pad"
      aria-label="Cần điều khiển đi bộ"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
      }}
      onLostPointerCapture={up}
      onPointerCancel={up}
      onPointerUp={up}
    >
      <span ref={dot} />
    </div>
  );
}
export function YardUI({
  yard,
  season,
  reduced,
  label,
  xp,
}: {
  yard: Yard;
  season: string;
  reduced: boolean;
  label: (id: number) => string;
  xp: number;
}) {
  const { port: p, notice, hide, place, setRun, groupCall } = yard;
  const { life, selected: id, panel, mode, apply, open } = p;
  const { title } = useContext(YardContext);
  const pet = life.pets.find((q) => q.id === id),
    breed = breeds[id],
    outside = outdoor(life);
  const [name, rename] = useState(''),
    [showList, list] = useState(false);
  const pendingAdoption = useRef<number | undefined>(undefined);
  const hero = panel === 'look',
    isQuick = panel === 'quick',
    isGear = panel === 'gear';
  useEffect(() => {
    rename(pet?.name ?? breed.name);
    list(false);
  }, [id, pet?.name, panel]);
  const edit = (value: Extract<Change, { type: 'edit' }>['value']) => apply({ type: 'edit', id, value });
  function switchMode(m: Camera) {
    open(null);
    p.setMode(m);
    hide(m === 'cinema');
  }
  useEffect(() => {
    if (pendingAdoption.current === undefined) return;
    if (panel !== 'pets' || pendingAdoption.current !== id) {
      pendingAdoption.current = undefined;
      return;
    }
    if (!pet) return;
    pendingAdoption.current = undefined;
    if (pet.mode === 'home') p.status('Đã nhận nuôi. Bạn mới đang nghỉ trong nhà.');
    else {
      switchMode('pet');
      p.status('Vuốt lên ' + pet.name + ' để âu yếm, chạm để chơi cùng.');
    }
  }, [panel, id, pet]);
  function doTool(tool: Tool, all = false) {
    groupCall(all);
    if (['ball', 'disc', 'yarn', 'carrot', 'call'].includes(tool)) {
      open(null);
      p.setMode('orbit');
      place(tool);
    } else p.action(tool, id);
  }
  const buttons = (s: string[], value: number, on: (i: number) => void) => (
    <div className="ql-options">
      {s.map((a, i) => (
        <button type="button" key={i} aria-pressed={i === value} onClick={() => on(i)}>
          {a}
        </button>
      ))}
    </div>
  );
  const close = () => {
    if (isGear) open('pets', id);
    else open(null);
  };
  if (p.hidden)
    return <button type="button" className="ql-return" aria-label="Chạm để trở về vườn" onClick={p.exitView} />;
  return (
    <>
      {notice && (
        <div className="ql-note" role="status">
          {notice}
        </div>
      )}
      {!panel && p.placing && (
        <div className="ql-hint ql-glass">
          Chạm vị trí trên sân {p.placing === 'call' ? 'để gọi' : 'để chơi'}
          <button onClick={() => p.exitView()}>Hủy</button>
        </div>
      )}
      {!panel && !p.placing && mode !== 'farm' && (
        <div className="ql-roam">
          <div className="ql-bar ql-glass">
            <button onClick={p.exitView}>
              <ChevronLeft /> Vườn
            </button>
            <span>{mode === 'walk' ? p.heroName || 'Đi dạo' : mode === 'pet' ? pet?.name : 'Tự do'}</span>
            <button aria-label="Góc nhìn" onClick={() => open('view')}>
              <CameraIcon />
            </button>
          </div>
          {mode === 'walk' && <Pad p={p} />}
          <div className="ql-side ql-glass">
            {mode === 'walk' && (
              <button aria-pressed={p.run} onClick={() => setRun(!p.run)}>
                <Footprints />
                {p.run ? 'Chạy' : 'Đi bộ'}
              </button>
            )}
            {mode === 'walk' && outside.length > 0 && (
              <button onClick={() => p.action('call', -1)}>
                <PawPrint /> Gọi đàn
              </button>
            )}
            {mode === 'pet' && pet && (
              <button onClick={() => open('quick', id)}>
                <Heart />
                Chơi cùng
              </button>
            )}
            <button aria-label="Ẩn giao diện" onClick={() => hide(true)}>
              <Eye />
            </button>
          </div>
        </div>
      )}
      {panel && (
        <div
          className={'ql-backdrop ' + (isQuick ? 'ql-quick' : '')}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <section className="ql-sheet" role="dialog" aria-label="Miền quê bình yên">
            <div className="ql-title">
              <button onClick={close} aria-label="Đóng">
                {isGear ? <ChevronLeft /> : <X />}
              </button>
              <strong>
                {hero
                  ? 'Nhân vật của tôi'
                  : panel === 'view'
                    ? 'Góc nhìn & đồ họa'
                    : isGear
                      ? 'Tủ phụ kiện'
                      : isQuick
                        ? pet?.name
                        : 'Nhà thú cưng'}
              </strong>
              {panel === 'pets' ? (
                <button onClick={() => list(!showList)}>
                  {showList ? 'Xem' : 'Bộ sưu tập'} · {life.pets.length}/12
                </button>
              ) : (
                <PawPrint />
              )}
            </div>
            <div className="ql-scroll">
              {panel === 'view' ? (
                <>
                  <small>GÓC NHÌN</small>
                  <div className="ql-options">
                    {(
                      [
                        ['farm', 'Quản lý'],
                        ['walk', 'Đi dạo'],
                        ['orbit', 'Xem bản đồ'],
                        ['cinema', 'Ngắm cảnh'],
                      ] as [Camera, string][]
                    ).map(([m, t]) => (
                      <button key={m} aria-pressed={m === mode} onClick={() => switchMode(m)}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <p>Khi đi dạo, chạm ghế để đọc sách, chòi để uống trà, võng để nghỉ hoặc ao để ngắm cảnh.</p>
                  <p>Chạm vào thú cưng để chơi cùng. Khi theo dõi, vuốt lên bạn nhỏ để âu yếm.</p>
                  <p>
                    Kéo để xem bản đồ. Chụm hai ngón hoặc lăn chuột để thu phóng. Chạm đúp đất trống để xem toàn
                    cảnh. Khi đi dạo, chạm đất, dùng cần điều khiển hoặc các phím WASD và mũi tên.
                  </p>
                  <div className="ql-options">
                    <button onClick={() => open('look')}>
                      <Shirt /> Trang phục
                    </button>
                    <button onClick={() => open('pets')}>
                      <PawPrint /> Thú cưng
                    </button>
                    <button
                      onClick={() => {
                        open(null);
                        hide(true);
                      }}
                    >
                      <Eye /> Ẩn giao diện
                    </button>
                  </div>
                  <small>ĐỒ HỌA · MỤC TIÊU {levels[life.quality].fps} FPS</small>
                  {buttons(qualityNames, life.quality, (value) => apply({ type: 'quality', value }))}
                  <p>
                    {title} · {xp.toFixed(1)}% EXP
                  </p>
                  <details>
                    <summary>{FARM_RELEASE.title}</summary>
                    {FARM_RELEASE.items.map((item) => (
                      <p key={item}>{item}</p>
                    ))}
                  </details>
                </>
              ) : showList && panel === 'pets' ? (
                <>
                  {outside.length > 1 && (
                    <button onClick={() => doTool('call', true)}>
                      <PawPrint /> Gọi cả đàn đến một chỗ
                    </button>
                  )}
                  <p>
                    Đang ở vườn {outside.length}/3 · Còn {available(life)} lượt nhận bạn mới. Mỗi kỷ niệm mới mở
                    thêm một lượt.
                  </p>
                  <div className="ql-gallery">
                    {breeds.map((b, i) => {
                      const owned = life.pets.find((q) => q.id === i);
                      return (
                        <button
                          key={i}
                          onClick={() => {
                            open('pets', i);
                            list(false);
                          }}
                        >
                          <Stamp
                            className="h-14 w-14"
                            subject={{ kind: 'pet', id: i, gear: owned?.accessory ?? 0, season }}
                          />
                          <b>{owned?.name ?? b.title}</b>
                          <span>
                            {owned
                              ? owned.mode === 'home'
                                ? 'Đang nghỉ'
                                : 'Ngoài vườn'
                              : available(life)
                                ? 'Có thể nhận'
                                : 'Chưa nhận'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  {!isQuick && (
                    <div className="ql-stage">
                      <Portrait port={p} hero={hero} season={season} reduced={reduced} />
                      {!hero && !isGear && (
                        <>
                          <button aria-label="Bạn trước" onClick={() => open('pets', (id + 11) % 12)}>
                            <ChevronLeft />
                          </button>
                          <button aria-label="Bạn sau" onClick={() => open('pets', (id + 1) % 12)}>
                            <ChevronRight />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                  {hero ? (
                    <>
                      <h3>
                        {p.heroName} · {title}
                      </h3>
                      <small>NHÂN VẬT</small>
                      {buttons(['Nam', 'Nữ'], life.look.sex, (sex) => apply({ type: 'dress', value: { sex } }))}
                      {buttons(['Tươi tắn', 'Mắt tròn', 'Điềm đạm'], life.look.face, (face) =>
                        apply({ type: 'dress', value: { face } }),
                      )}
                      <div className="ql-options">
                        {skinColors.map((c, i) => (
                          <button
                            aria-label={'Tông da ' + (i + 1)}
                            key={i}
                            aria-pressed={life.look.skin === i}
                            onClick={() => apply({ type: 'dress', value: { skin: i } })}
                          >
                            <span
                              style={{
                                backgroundColor: '#' + c.toString(16),
                                width: 34,
                                height: 20,
                                borderRadius: 12,
                              }}
                            />
                          </button>
                        ))}
                      </div>
                      <small>TÓC & MŨ</small>
                      {buttons(hairStyles, life.look.hair, (hair) => apply({ type: 'dress', value: { hair } }))}
                      {buttons(hats, life.look.hat, (hat) => apply({ type: 'dress', value: { hat } }))}
                      <small>TRANG PHỤC</small>
                      {buttons(outfits, life.look.outfit, (outfit) => apply({ type: 'dress', value: { outfit } }))}
                      <button
                        aria-pressed={life.look.autoRain}
                        onClick={() => apply({ type: 'dress', value: { autoRain: !life.look.autoRain } })}
                      >
                        {life.look.autoRain && <Check />}Tự mặc áo mưa
                      </button>
                      <button className="primary" onClick={() => switchMode('walk')}>
                        <Footprints /> Đi dạo
                      </button>
                    </>
                  ) : isGear && pet ? (
                    <>
                      <p>
                        {pet.name} · {pet.memories.length} kỷ niệm
                      </p>
                      <div className="ql-options">
                        {accessories.map((a, i) => (
                          <button
                            key={a}
                            aria-pressed={pet.accessory === i}
                            disabled={pet.memories.length < accessoryCost(i)}
                            onClick={() => edit({ accessory: i })}
                          >
                            {a}
                            {pet.memories.length < accessoryCost(i) ? ' · ' + accessoryCost(i) + ' ♥' : ''}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      {!isQuick && (
                        <>
                          <h3>{breed.title}</h3>
                          <p>{breed.character}</p>
                          <div className="ql-options">
                            <input
                              aria-label="Tên bạn nhỏ"
                              maxLength={20}
                              value={name}
                              onChange={(e) => rename(e.target.value)}
                            />
                            {pet && (
                              <button disabled={!name.trim() || name === pet.name} onClick={() => edit({ name })}>
                                Đổi tên
                              </button>
                            )}
                          </div>
                        </>
                      )}
                      {!pet ? (
                        <>
                          <button
                            className="primary"
                            disabled={!available(life)}
                            onClick={() => {
                              pendingAdoption.current = id;
                              apply({ type: 'adopt', id, name });
                            }}
                          >
                            {available(life) ? 'Nhận nuôi miễn phí' : 'Thêm một kỷ niệm để nhận nuôi'}
                          </button>
                          <p>
                            Bạn đầu tiên miễn phí. Có thể đón cả 12 bạn, tối đa 3 bạn cùng ra vườn. Không cần chăm
                            hằng ngày.
                          </p>
                        </>
                      ) : (
                        <>
                          <p>
                            ♥ {affection[bond(pet)]} · {pet.mode === 'home' ? 'Trong nhà' : label(id)}
                          </p>
                          {pet.mode !== 'home' && (
                            <>
                              <div className="ql-options">
                                <button onClick={() => doTool('stroke')}>
                                  <Hand />
                                  Vuốt ve
                                </button>
                                <button onClick={() => doTool('feed')}>Cho ăn</button>
                                <button onClick={() => doTool('cuddle')}>Ôm</button>
                                <button onClick={() => doTool('call')}>Gọi lại</button>
                                {outside.length > 1 && (
                                  <button onClick={() => doTool('call', true)}>Gọi cả đàn</button>
                                )}
                                {games[breed.kind].map(([tool, title]) => (
                                  <button key={tool} onClick={() => doTool(tool)}>
                                    <CirclePlay />
                                    {title}
                                  </button>
                                ))}
                                <button onClick={() => switchMode('pet')}>
                                  <CameraIcon />
                                  Theo dõi
                                </button>
                              </div>
                            </>
                          )}
                          <div className="ql-options">
                            <button onClick={() => open('gear', id)}>
                              <Shirt />
                              Phụ kiện
                            </button>
                            {isQuick && (
                              <button onClick={() => open('pets', id)}>
                                <Home />
                                Quản lý
                              </button>
                            )}
                          </div>
                          {!isQuick && (
                            <>
                              <small>NGOÀI VƯỜN · {outside.length}/3</small>
                              <div className="ql-options">
                                {(['roam', 'follow', 'home'] as const).map((m, i) => (
                                  <button
                                    key={m}
                                    disabled={pet.mode === 'home' && outside.length >= 3 && m !== 'home'}
                                    aria-pressed={pet.mode === m}
                                    onClick={() => {
                                      edit({ mode: m });
                                      if (m === 'home' && mode === 'pet') p.setMode('farm');
                                    }}
                                  >
                                    {['Thả tự do', 'Theo chủ', 'Về nhà'][i]}
                                  </button>
                                ))}
                              </div>
                              {outside.length >= 3 && pet.mode === 'home' && (
                                <p>Cho một bạn về nhà trước khi thả thêm.</p>
                              )}
                              <small>KỶ NIỆM · {pet.memories.length}/8</small>
                              <p>
                                Mỗi trải nghiệm chỉ ghi dấu một lần. Cứ hai kỷ niệm, hai bạn lại thân hơn. Không có
                                EXP hay tiền thưởng.
                              </p>
                              <div className="ql-memories">
                                {Object.entries(memories).map(([key, title]) => (
                                  <span key={key}>
                                    {pet.memories.some((k) => k === key) ? '♥' : '♡'} {title}
                                  </span>
                                ))}
                              </div>
                            </>
                          )}
                        </>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
