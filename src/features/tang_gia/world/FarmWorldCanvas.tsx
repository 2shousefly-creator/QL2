import { YardUI, useCourtyard } from '../cozy/Courtyard';
import { PawPrint, Camera, Shirt, Map as MapIcon } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Bird,
  BookOpen,
  Bug,
  CloudRain,
  CloudSun,
  Coins,
  Droplets,
  Egg,
  Eye,
  EyeOff,
  FlaskConical,
  Info,
  Lock,
  Moon,
  MoreHorizontal,
  PlusCircle,
  RefreshCw,
  Shovel,
  Sprout,
  Store,
  Sun,
  UserRound,
  Utensils,
  Volume2,
  VolumeX,
  Warehouse,
  Wheat,
  Wind,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { QUALITY_CONFIG } from '../weatherEngine';
import type { FarmWorldControls, FarmWorldProps } from './FarmWorldScene';
import { mountHomestead, type SceneHandle } from '../illustrated/scene';
import './farm-world.css';

class WorldBoundary extends React.Component<
  { fallback: React.ReactNode; onFailure(): void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function FarmWorldCanvas({
  model,
  reducedMotion,
}: {
  model: Omit<FarmWorldProps, 'publish'>;
  reducedMotion: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SceneHandle | null>(null);
  const controlRef = useRef<FarmWorldControls | null>(null);
  const troughFloatRef = useRef<HTMLButtonElement | null>(null);
  const farmerFloatRef = useRef<HTMLDivElement | null>(null);
  const plotChipsLayerRef = useRef<HTMLDivElement | null>(null);
  const zoomTextRef = useRef<HTMLButtonElement | null>(null);

  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPlotInfo, setShowPlotInfo] = useState(true);
  const [following, setFollowing] = useState(false);

  const yard = useCourtyard(
    !!model.blocked,
    () => {
      model.clearSelection();
      setMenuOpen(false);
      controlRef.current?.follow(false);
    },
    model.soundEnabled !== false,
  );
  const { port } = yard;
  const explore = port.hidden || port.mode !== 'farm' || !!port.panel || !!port.placing;
  const latestPropsRef = useRef({ model, reducedMotion, showPlotInfo });
  latestPropsRef.current = { model, reducedMotion, showPlotInfo };

  const s = model.snapshot;
  const blocked = model.blocked;
  const selectedPlot = model.selectedPlot === null ? null : (s.plots[model.selectedPlot] ?? null);
  const selectedAnimal = model.selectedAnimal
    ? (s.animals.find((a) => a.id === model.selectedAnimal) ?? null)
    : null;

  useEffect(() => {
    if (failed) return;
    const container = viewportRef.current;
    if (!container) return;

    const fullProps: FarmWorldProps & { courtyard: typeof port } = {
      ...latestPropsRef.current.model,
      courtyard: port,
      showPlotInfo: latestPropsRef.current.showPlotInfo,
      publish: () => {},
    };

    // One automatic retry with a fresh, smaller canvas. Never persist a graphics
    // downgrade to the player's save or loop on a device without Canvas support.
    const compact = attempt > 0;
    function recover() {
      if (compact) setFailed(true);
      else setAttempt(1);
    }

    let handle: ReturnType<typeof mountHomestead>;
    try {
      handle = mountHomestead(container, fullProps, latestPropsRef.current.reducedMotion, {
        compact,
        onReady(controls, isFollowing, zoomPct) {
          controlRef.current = controls;
          setFollowing((prev) => (prev === isFollowing ? prev : isFollowing));
          if (zoomTextRef.current) {
            zoomTextRef.current.textContent = `${zoomPct}%`;
          }
        },
        onZoomPercent(zoomPct) {
          if (zoomTextRef.current) {
            zoomTextRef.current.textContent = `${zoomPct}%`;
          }
        },
        onProjections(proj) {
          const tEl = troughFloatRef.current;
          if (tEl) {
            if (proj.trough.visible) {
              tEl.style.opacity = '1';
              tEl.style.pointerEvents = 'auto';
              tEl.style.transform = `translate3d(${Math.round(proj.trough.x)}px, ${Math.round(proj.trough.y)}px, 0) translate(-50%, -100%)`;
            } else {
              tEl.style.opacity = '0';
              tEl.style.pointerEvents = 'none';
            }
          }

          const fEl = farmerFloatRef.current;
          if (fEl) {
            if (proj.farmer.visible && proj.farmer.label) {
              fEl.style.opacity = '1';
              fEl.style.transform = `translate3d(${Math.round(proj.farmer.x)}px, ${Math.round(proj.farmer.y)}px, 0) translate(-50%, -100%)`;
              const span = fEl.firstElementChild as HTMLElement | null;
              if (span && span.textContent !== proj.farmer.label) {
                span.textContent = proj.farmer.label;
              }
            } else {
              fEl.style.opacity = '0';
            }
          }

          const layer = plotChipsLayerRef.current;
          if (layer) {
            if (!latestPropsRef.current.showPlotInfo) {
              layer.style.display = 'none';
            } else {
              layer.style.display = 'block';
              const chipMap = new Map(proj.plots.map((c) => [c.index, c]));
              for (const child of Array.from(layer.children) as HTMLElement[]) {
                const idx = Number(child.dataset.plotIdx);
                const chip = chipMap.get(idx);
                if (chip && chip.visible) {
                  child.style.opacity = '1';
                  child.style.transform = `translate3d(${Math.round(chip.x)}px, ${Math.round(chip.y)}px, 0) translate(-50%, -100%)`;
                } else {
                  child.style.opacity = '0';
                }
              }
            }
          }
        },
        onError: recover,
      });
    } catch (error) {
      console.error('Không thể khởi tạo Tăng Gia 2D', error);
      container.replaceChildren();
      recover();
      return;
    }

    sceneRef.current = handle;
    return () => {
      sceneRef.current = null;
      controlRef.current = null;
      handle.dispose();
    };
  }, [failed, attempt]);

  useEffect(() => {
    sceneRef.current?.updateProps(
      {
        ...model,
        courtyard: port,
        showPlotInfo,
        publish: () => {},
      },
      reducedMotion,
    );
  }, [model, reducedMotion, showPlotInfo, port]);

  const WeatherIcon =
    s.weather === 'rain'
      ? CloudRain
      : s.weather === 'sunny'
        ? s.phase === 'night'
          ? Moon
          : Sun
        : s.weather === 'cool'
          ? CloudSun
          : Wind;

  const menuAlertCount = s.logisticsReadyCount + (s.affordableUpgradesCount > 0 ? 1 : 0);

  const hasBatchActions =
    model.tab === 'garden' &&
    !selectedPlot &&
    !selectedAnimal &&
    (s.batchCounts.readyPlots > 0 ||
      s.batchCounts.dryPlots > 0 ||
      s.batchCounts.pestPlots > 0 ||
      s.batchCounts.replantPlots > 0);

  const focus = (target: 'garden' | 'pen' | 'worker' | 'center') => {
    controlRef.current?.focus(target);
    if (target === 'garden' || target === 'pen') model.selectTab(target);
  };

  const semantics = (
    <div className="sr-only" aria-label="Đối tượng nông trại">
      {s.plots.map((p) => (
        <button key={p.index} disabled={blocked} onClick={() => model.selectPlot(p.index)}>
          {p.index + 1}. {p.title}
        </button>
      ))}
      {s.animals.map((a) => (
        <button key={a.id} disabled={blocked} onClick={() => model.selectAnimal(a.id)}>
          {a.title}
        </button>
      ))}
      <button disabled={blocked} onClick={model.openTrough}>
        Máng ăn · {s.feedLabel}
      </button>
    </div>
  );

  const fallback = (
    <div className="farm-world-recovery">
      <p>Đồ họa 2D tạm gián đoạn — dữ liệu trang trại vẫn an toàn.</p>
      <button
        onClick={() => {
          setFailed(false);
          setAttempt(0);
        }}
      >
        Mở lại cảnh 2D
      </button>
      <div className="farm-world-fallback">
        {s.plots.map((p) => (
          <button key={p.index} disabled={blocked} onClick={() => model.selectPlot(p.index)}>
            Ô #{p.index + 1}: {p.title}
          </button>
        ))}
      </div>
    </div>
  );

  const feedColor = s.feed <= 20 ? '#ef4444' : s.feed <= 50 ? '#f59e0b' : '#4ade80';

  return (
    <div
      className="farm-world-shell farm-world-shell--portrait"
      data-season={s.season}
      data-phase={s.phase}
      data-explore={explore && !failed}
      data-quiet={port.hidden && !failed}
      onClick={(e) => {
        e.stopPropagation();
        if (menuOpen) setMenuOpen(false);
      }}
    >
      {/* 1. Full-height Interactive 2D Viewport */}
      <div
        className="farm-world-viewport"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setMenuOpen(false);
            model.clearSelection();
          }
        }}
      >
        {failed ? (
          fallback
        ) : (
          <WorldBoundary key={attempt} fallback={fallback} onFailure={() => setFailed(true)}>
            <div ref={viewportRef} className="farm-map-mount" />
          </WorldBoundary>
        )}

        {/* World-Space Floating Trough % + Progress Bar */}
        {!failed && (
          <button
            ref={troughFloatRef}
            type="button"
            disabled={blocked}
            onClick={model.openTrough}
            className={`farm-trough-float ${s.feed <= 20 ? 'is-low' : ''}`}
            aria-label={`Máng ăn còn ${s.feedLabel}`}
            style={{ opacity: 0, pointerEvents: 'none' }}
          >
            <div className="farm-trough-float__head">
              <Utensils className="w-3 h-3 shrink-0" />
              <span>{s.feedLabel}</span>
            </div>
            <div className="farm-trough-float__track">
              <div
                className="farm-trough-float__fill"
                style={{
                  width: `${Math.max(0, Math.min(100, s.feed))}%`,
                  backgroundColor: feedColor,
                }}
              />
            </div>
          </button>
        )}

        {/* World-Space Floating Farmer Chore Chip */}
        {!failed && (
          <div ref={farmerFloatRef} className="farm-farmer-float" style={{ opacity: 0 }} aria-hidden="true">
            <span>...</span>
          </div>
        )}

        {/* World-Space Plot Status Badges (only urgent/ready plots to keep screen clean) */}
        {!failed && (
          <div ref={plotChipsLayerRef} className="farm-plot-chips-layer" aria-hidden="true">
            {s.plots.map((p) => {
              const show =
                p.status === 'ready' ||
                p.pest ||
                (p.status === 'growing' && p.thirsty) ||
                model.selectedPlot === p.index;
              if (!show) return null;
              const badgeTone =
                p.status === 'ready' ? 'ready' : p.pest ? 'pest' : p.thirsty ? 'water' : 'selected';
              const badgeText =
                p.status === 'ready' ? 'Thu' : p.pest ? 'Sâu' : p.thirsty ? 'Khô' : p.timer || `#${p.index + 1}`;
              return (
                <div
                  key={p.index}
                  data-plot-idx={p.index}
                  data-tone={badgeTone}
                  className="farm-plot-chip"
                  style={{ opacity: 0 }}
                >
                  {badgeText}
                </div>
              );
            })}
          </div>
        )}

        {/* Top Floating Compact HUD (Portrait-First) */}
        <header className="farm-top-hud">
          <div className="farm-wallet-pill">
            <div className="farm-wallet-row">
              <Coins className="w-4 h-4 text-amber-300 shrink-0" />
              <strong>{s.gold}</strong>
            </div>
          </div>

          <div className="farm-top-right">
            <button
              type="button"
              disabled={blocked}
              onClick={model.openWeather}
              className="farm-pill-btn farm-weather-pill"
              aria-label={`${s.seasonLabel} · ${s.weatherLabel}`}
            >
              <WeatherIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                {s.seasonLabel} · {s.weatherLabel}
              </span>
            </button>

            <div className="relative">
              <button
                type="button"
                disabled={blocked}
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((v) => !v);
                }}
                className="farm-pill-btn farm-more-btn"
                aria-label="Mở menu phụ"
                aria-expanded={menuOpen}
              >
                <MoreHorizontal className="w-4 h-4" />
                {menuAlertCount > 0 && <span className="farm-alert-dot" aria-hidden="true" />}
              </button>

              {menuOpen && (
                <div className="farm-more-popover" onClick={(e) => e.stopPropagation()} role="menu">
                  {model.openLogistics && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        model.openLogistics?.();
                      }}
                    >
                      <ClipboardCheckIcon />
                      <span>Đơn Hàng</span>
                      {s.logisticsReadyCount > 0 && <em className="farm-pop-badge">{s.logisticsReadyCount}</em>}
                    </button>
                  )}
                  {model.openUpgrades && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        model.openUpgrades?.();
                      }}
                    >
                      <ArrowUpCircle className="w-4 h-4 text-emerald-400" />
                      <span>Nâng Cấp</span>
                      {s.affordableUpgradesCount > 0 && (
                        <em className="farm-pop-badge">{s.affordableUpgradesCount}</em>
                      )}
                    </button>
                  )}
                  {model.openAlmanac && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        model.openAlmanac?.();
                      }}
                    >
                      <BookOpen className="w-4 h-4 text-sky-300" />
                      <span>Sổ Tay</span>
                    </button>
                  )}
                  <button type="button" onClick={() => setShowPlotInfo((v) => !v)}>
                    {showPlotInfo ? (
                      <Eye className="w-4 h-4 text-amber-300" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-slate-400" />
                    )}
                    <span>{showPlotInfo ? 'Ẩn nhãn ô đất' : 'Hiện nhãn ô đất'}</span>
                  </button>
                  {model.onToggleSound && (
                    <button type="button" onClick={model.onToggleSound}>
                      {model.soundEnabled === false ? (
                        <VolumeX className="w-4 h-4 text-slate-400" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-emerald-300" />
                      )}
                      <span>{model.soundEnabled === false ? 'Bật âm thanh' : 'Tắt âm thanh'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      model.openRelease();
                    }}
                  >
                    <Info className="w-4 h-4 text-slate-300" />
                    <span>Cập Nhật</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Compact Zone Switcher (Vườn / Chuồng / Nông dân) */}
        <div className="farm-zone-switch">
          <button
            type="button"
            disabled={blocked}
            data-active={model.tab === 'garden' || undefined}
            onClick={() => focus('garden')}
          >
            <Sprout className="w-3.5 h-3.5" />
            <span>Vườn</span>
          </button>
          <button
            type="button"
            disabled={blocked}
            data-active={model.tab === 'pen' || undefined}
            onClick={() => focus('pen')}
          >
            <Bird className="w-3.5 h-3.5" />
            <span>Chuồng</span>
            {s.feed <= 20 && s.animals.length > 0 && (
              <span aria-label="Ít thức ăn" style={{ color: '#ff9b7f' }}>
                !
              </span>
            )}
          </button>
          <button
            type="button"
            aria-label="Toàn cảnh nông trại"
            title="Toàn cảnh"
            disabled={blocked}
            onClick={() => {
              model.clearSelection();
              focus('center');
            }}
          >
            <MapIcon size={16} />
          </button>
          <button type="button" disabled={blocked || failed} onClick={() => port.open('pets')}>
            <PawPrint size={15} />
            Thú cưng
          </button>
          <button
            type="button"
            aria-label="Góc nhìn và đồ họa"
            disabled={blocked || failed}
            onClick={() => port.open('view')}
          >
            <Camera size={16} />
          </button>
          {s.worker?.status === 'employed' && (
            <button
              type="button"
              disabled={blocked}
              data-active={following || undefined}
              onClick={() => {
                const next = !following;
                controlRef.current?.follow(next);
                if (next) {
                  controlRef.current?.focus('worker');
                  controlRef.current?.follow(true);
                }
              }}
              title="Theo dõi nông dân"
            >
              <UserRound className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Desktop-only subtle zoom controls (hidden on touch/mobile portrait where pinch zoom works) */}
        {!failed && (
          <div className="farm-desktop-zoom" aria-label="Thu phóng">
            <button
              type="button"
              disabled={blocked}
              onClick={() => controlRef.current?.zoom(0.84)}
              aria-label="Thu nhỏ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              ref={zoomTextRef}
              type="button"
              disabled={blocked}
              onClick={() => controlRef.current?.resetZoom()}
            >
              100%
            </button>
            <button
              type="button"
              disabled={blocked}
              onClick={() => controlRef.current?.zoom(1.18)}
              aria-label="Phóng to"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Contextual Bottom-Overlay Area: Batch Strip OR Selected Plot/Animal Card OR Pen Quick Bar */}
        <div className="farm-bottom-context">
          {hasBatchActions && (
            <div className="farm-batch-strip" aria-label="Thao tác nhanh">
              {s.batchCounts.readyPlots > 0 && model.harvestAll && (
                <button type="button" data-tone="ready" disabled={blocked} onClick={model.harvestAll}>
                  <Wheat className="w-3.5 h-3.5" /> Thu tất ({s.batchCounts.readyPlots})
                </button>
              )}
              {s.batchCounts.dryPlots > 0 && model.waterAll && (
                <button type="button" data-tone="water" disabled={blocked} onClick={model.waterAll}>
                  <Droplets className="w-3.5 h-3.5" /> Tưới tất ({s.batchCounts.dryPlots})
                </button>
              )}
              {s.batchCounts.pestPlots > 0 && model.treatAll && (
                <button type="button" data-tone="pest" disabled={blocked} onClick={model.treatAll}>
                  <Bug className="w-3.5 h-3.5" /> Diệt sâu ({s.batchCounts.pestPlots})
                </button>
              )}
              {s.batchCounts.replantPlots > 0 && model.replantAll && (
                <button type="button" data-tone="replant" disabled={blocked} onClick={model.replantAll}>
                  <RefreshCw className="w-3.5 h-3.5" /> Gieo lại ({s.batchCounts.replantPlots})
                </button>
              )}
            </div>
          )}

          {!failed && !selectedPlot && !selectedAnimal && model.tab === 'pen' && (
            <div className="farm-pen-quickbar" aria-label="Quản lý chuồng nuôi">
              {model.openEnterPen && (
                <button type="button" disabled={blocked} onClick={model.openEnterPen}>
                  <PlusCircle className="w-4 h-4 text-emerald-300" />
                  <span>Thả nuôi</span>
                </button>
              )}
              {model.openFeed && (
                <button
                  type="button"
                  disabled={blocked}
                  data-warning={s.feed <= 20 || undefined}
                  onClick={model.openFeed}
                >
                  <Wheat className="w-4 h-4 text-amber-300" />
                  <span>Cho ăn ({s.feedLabel})</span>
                </button>
              )}
              {model.sellAllEggsQuick && (
                <button
                  type="button"
                  disabled={blocked}
                  data-primary={s.eggs > 0 || undefined}
                  onClick={model.sellAllEggsQuick}
                >
                  <Egg className="w-4 h-4" />
                  <span>Bán trứng ({s.eggs})</span>
                </button>
              )}
              <button type="button" disabled={blocked} onClick={model.openTrough}>
                <Utensils className="w-4 h-4 text-sky-300" />
                <span>Máng ăn</span>
              </button>
            </div>
          )}

          {!failed && (selectedPlot || selectedAnimal) && (
            <aside className="farm-selection-card" aria-live="polite">
              <div className="farm-selection-card__head">
                <div className="farm-selection-card__title">
                  <strong className="truncate">
                    {selectedPlot ? `Ô #${selectedPlot.index + 1} · ${selectedPlot.title}` : selectedAnimal?.title}
                  </strong>
                  {selectedPlot?.quality && (
                    <span className="farm-quality-badge" data-quality={selectedPlot.quality}>
                      {QUALITY_CONFIG[selectedPlot.quality].name}
                    </span>
                  )}
                  <span className="farm-selection-card__timer">
                    {selectedPlot?.timer ||
                      selectedAnimal?.timer ||
                      (selectedPlot?.status === 'empty' ? 'Ô trống' : '')}
                  </span>
                </div>
                <button
                  type="button"
                  className="farm-sel-close"
                  disabled={blocked}
                  aria-label="Đóng"
                  onClick={model.clearSelection}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedPlot && selectedPlot.status !== 'locked' && (
                <div className="farm-sel-meters">
                  <div>
                    <span>Ẩm {Math.round(selectedPlot.moisture)}%</span>
                    <div>
                      <i
                        style={{
                          width: `${Math.max(0, Math.min(100, selectedPlot.moisture))}%`,
                          background: selectedPlot.thirsty ? '#f59e0b' : '#38bdf8',
                        }}
                      />
                    </div>
                  </div>
                  {selectedPlot.status === 'growing' && (
                    <>
                      <div>
                        <span>Lớn {Math.round((selectedPlot.growth ?? 0) * 100)}%</span>
                        <div>
                          <i
                            style={{
                              width: `${Math.round((selectedPlot.growth ?? 0) * 100)}%`,
                              background: '#4ade80',
                            }}
                          />
                        </div>
                      </div>
                      <div>
                        <span>Sâu {Math.round(selectedPlot.pestPressure ?? 0)}%</span>
                        <div>
                          <i
                            style={{
                              width: `${Math.round(selectedPlot.pestPressure ?? 0)}%`,
                              background: selectedPlot.pest ? '#ef4444' : '#a3e635',
                            }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {selectedAnimal && !selectedAnimal.dead && (
                <div className="farm-sel-meters">
                  <div>
                    <span>
                      Sống còn {Math.round(selectedAnimal.lifeRatio * 100)}% ({selectedAnimal.lifeRemaining})
                    </span>
                    <div>
                      <i
                        style={{
                          width: `${Math.round(selectedAnimal.lifeRatio * 100)}%`,
                          background: selectedAnimal.weak ? '#f59e0b' : '#34d399',
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="farm-selection-actions">
                {selectedPlot?.status === 'ready' && model.quickHarvestPlot && (
                  <button type="button" data-primary="true" disabled={blocked} onClick={model.quickHarvestPlot}>
                    <Wheat className="w-4 h-4" /> Thu hoạch
                  </button>
                )}
                {selectedPlot?.status === 'empty' && selectedPlot.canReplant && model.quickReplantPlot && (
                  <button type="button" data-primary="true" disabled={blocked} onClick={model.quickReplantPlot}>
                    <RefreshCw className="w-4 h-4" /> Gieo lại
                  </button>
                )}
                {selectedPlot?.status === 'empty' && model.openPlantModal && (
                  <button
                    type="button"
                    data-primary={!selectedPlot.canReplant || undefined}
                    disabled={blocked}
                    onClick={model.openPlantModal}
                  >
                    <Sprout className="w-4 h-4" /> Gieo hạt
                  </button>
                )}
                {selectedPlot?.status === 'locked' && model.unlockSelectedPlot && (
                  <button type="button" data-primary="true" disabled={blocked} onClick={model.unlockSelectedPlot}>
                    <Lock className="w-4 h-4" /> Khai hoang
                  </button>
                )}
                {selectedPlot &&
                  selectedPlot.status !== 'locked' &&
                  selectedPlot.moisture < 98 &&
                  model.quickWaterPlot && (
                    <button type="button" disabled={blocked} onClick={model.quickWaterPlot}>
                      <Droplets className="w-4 h-4" /> Tưới
                    </button>
                  )}
                {selectedPlot?.pest && model.quickTreatPlot && (
                  <button type="button" data-danger="true" disabled={blocked} onClick={model.quickTreatPlot}>
                    <Bug className="w-4 h-4" /> Diệt sâu
                  </button>
                )}
                {selectedPlot?.status === 'growing' && !selectedPlot.fertilizer && model.openFertilizeModal && (
                  <button type="button" disabled={blocked} onClick={model.openFertilizeModal}>
                    <FlaskConical className="w-4 h-4" /> Bón phân
                  </button>
                )}
                {selectedPlot?.status === 'growing' && model.quickClearPlot && (
                  <button type="button" disabled={blocked} onClick={model.quickClearPlot}>
                    <Shovel className="w-4 h-4" /> Nhổ
                  </button>
                )}
                {selectedAnimal && model.openTrough && (
                  <button type="button" data-primary="true" disabled={blocked} onClick={model.openTrough}>
                    <Utensils className="w-4 h-4" /> Máng ăn
                  </button>
                )}
                {selectedAnimal && model.quickDismissAnimal && (
                  <button type="button" disabled={blocked} onClick={model.quickDismissAnimal}>
                    <X className="w-4 h-4" /> {selectedAnimal.dead ? 'Dọn' : 'Đuổi'}
                  </button>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* Clean 4-Button Portrait Thumb Dock */}
      <footer className="farm-thumb-dock" aria-label="Thanh tác vụ chính">
        <button type="button" disabled={blocked} onClick={model.openStore}>
          <Store className="w-5 h-5 text-amber-300" />
          <span>Cửa hàng</span>
        </button>

        <button type="button" disabled={blocked} onClick={model.openWarehouse}>
          <Warehouse className="w-5 h-5 text-sky-300" />
          <span>Kho</span>
          {s.eggs > 0 && <em className="farm-dock-badge">{s.eggs}</em>}
        </button>

        <button type="button" disabled={blocked || failed} onClick={() => port.open('look')}>
          <Shirt size={20} />
          <span>Nhân vật</span>
        </button>

        <button type="button" disabled={blocked} onClick={model.openEmployee}>
          <UserRound className="w-5 h-5 text-amber-200" />
          <span>Nông dân</span>
          {s.worker?.status === 'employed' && <span className="farm-worker-dot" aria-hidden="true" />}
        </button>
      </footer>

      {!failed && !blocked && (
        <YardUI
          yard={yard}
          reduced={reducedMotion}
          season={s.season}
          xp={s.xp}
          label={(id) => sceneRef.current?.petLabel(id) ?? 'Đang chơi'}
        />
      )}
      {semantics}
    </div>
  );
}

function ClipboardCheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4 text-amber-300 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="m9 14 2 2 4-4" />
    </svg>
  );
}
