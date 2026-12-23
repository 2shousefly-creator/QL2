import { CoreMaterialPanel } from "../../components/core-visual/CoreMaterialPanel";
import { ArchiveScene } from "../profile/pixi/ArchiveScene";
import "../../styles/core-records.css";
import React, { useState, useRef } from "react";
import { Bell, BellOff, Check, Clock, Coins, Download, Eye, Gift, RefreshCw, RotateCcw, Shield, Sparkles, Tag, Upload, User, Volume2, VolumeX, X, Zap } from "lucide-react";
import { Avatar, AVATAR_SEEDS } from "../../components/Avatar";
import { formatXp, formatDuration } from "../../game/xpEngine";
import { getPlayerRank, getXpProgressDetails } from "../../game/selectors";
import { soundManager } from "../../game/audio";
import { GameState } from "../../game/types";
import { RANK_FAMILIES } from "../../game/rankFamilies";
import { RANK_STEPS } from "../../game/rankBuilder";
import { localGameRepository } from "../../storage/LocalGameRepository";
import { redeemCoupon } from "../../game/coupons/couponEngine";
import { requestNotificationPermission } from "../../game/notifications";
import {
  subscribeAndRegisterWebPush,
  sendTestServerPush,
  scheduleTestServerPush,
  fetchPushDiagnosticStatus,
  syncXpFullPushSchedule,
  getDevicePushId,
  isPushSupported,
  isPushSnapshotSynced,
} from "../../game/pushManager";
import { performAppUpdate } from "../../app-update/appUpdateService";
import { serverPushEnabled, serverPushUnavailableMessage } from '../../game/webDeployment';
import { parseTransfer, TRANSFER_MAX_BYTES } from '../../storage/saveTransfer';
import { APP_BUILD_ID, getShortBuildId } from "../../app-update/buildInfo";
import { getInstalledBuildVersion, fetchLatestVersion } from "../../app-update/versionService";
import { CommandHeader } from "../../components/military/MilitaryUI";
import { AppModal, ModalButton, OverlayBody, OverlayFooter, OverlayHeader } from "../../components/overlay/AppOverlay";

type ProfileScreenProps = {
  state: GameState;
  onUpdateState: (updater: (draft: GameState) => void) => void;
  onResetGame: () => void;
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  state,
  onUpdateState,
  onResetGame,
}) => {
  const currentRank = getPlayerRank(state);
  const xpDetails = getXpProgressDetails(state);
  const currentFamily = RANK_FAMILIES.find((f) => f.id === currentRank.familyId) || RANK_FAMILIES[0];


  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(state.player.displayName);
  const [section, setSection] = useState<"overview" | "settings" | "data">("overview");
  const [profileModal, setProfileModal] = useState<"avatar" | "coupon" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{ kind: "reset" } | { kind: "import"; json: string } | null>(null);
  const [importing, setImporting] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [showImportBox, setShowImportBox] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [couponNotice, setCouponNotice] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [isUpdatingApp, setIsUpdatingApp] = useState(false);
  const [updateNotice, setUpdateNotice] = useState<string | null>(null);
  const [installedBuildId, setInstalledBuildId] = useState<string>("");
  const [latestServerBuildId, setLatestServerBuildId] = useState<string | null>(null);
  const [swState, setSwState] = useState<string>("Không rõ");

  React.useEffect(() => {
    const installed = getInstalledBuildVersion();
    setInstalledBuildId(installed?.buildId || "Chưa có (legacy)");

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (!reg) {
          setSwState("Chưa đăng ký");
        } else if (reg.waiting) {
          setSwState("Đang chờ kích hoạt");
        } else if (reg.active) {
          setSwState("Đang hoạt động");
        } else {
          setSwState("Đang cài đặt");
        }
      }).catch(() => setSwState("Lỗi"));
    }

    fetchLatestVersion()
      .then((manifest) => setLatestServerBuildId(manifest.buildId))
      .catch(() => {});
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setNotice("Vui lòng chọn một tệp hình ảnh hợp lệ!");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 256;
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;

        canvas.width = maxDim;
        canvas.height = maxDim;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, maxDim, maxDim);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
          onUpdateState((draft) => {
            draft.player.avatarSeed = dataUrl;
          });
          soundManager.playClick();
          setProfileModal(null);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveName = () => {
    if (nameInput.trim()) {
      onUpdateState((draft) => {
        draft.player.displayName = nameInput.trim();
      });
    }
    setIsEditingName(false);
  };

  const handleSelectAvatar = (seed: string) => {
    onUpdateState((draft) => {
      draft.player.avatarSeed = seed;
    });
    soundManager.playClick();
    setProfileModal(null);
  };

  const handleToggleSound = () => {
    soundManager.playClick();
    onUpdateState((draft) => {
      draft.settings.soundEnabled = !draft.settings.soundEnabled;
    });
  };

  const handleToggleReducedMotion = () => {
    soundManager.playClick();
    onUpdateState((draft) => {
      draft.settings.reducedMotion = !draft.settings.reducedMotion;
    });
  };

  const [pushStatusData, setPushStatusData] = useState<any>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [isTestingPush, setIsTestingPush] = useState(false);
  const [isSchedulingPush, setIsSchedulingPush] = useState(false);
  const [scheduledPushNotice, setScheduledPushNotice] = useState<string | null>(null);

  const loadPushDiagnostics = async () => {
    const data = await fetchPushDiagnosticStatus();
    setPushStatusData(data);
  };

  const handleToggleNotifications = async () => {
    soundManager.playClick();
    const nextState = !state.settings.notificationsEnabled;
    if (nextState) {
      if (!serverPushEnabled) { setExportNotice(serverPushUnavailableMessage); return; }
      const granted = await requestNotificationPermission();
      if (!granted) {
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "denied") {
          setNotice("Quyền gửi thông báo đang bị chặn trong cài đặt trình duyệt. Vui lòng bật quyền thông báo trong cài đặt trang web!");
        } else {
          setNotice("Chưa cấp quyền thông báo trình duyệt.");
        }
        onUpdateState((draft) => {
          draft.settings.notificationsEnabled = false;
        });
        return;
      }

      setExportNotice("Đang bật thông báo…");
      const regSuccess = await subscribeAndRegisterWebPush();
      if (regSuccess) {
        onUpdateState((draft) => {
          draft.settings.notificationsEnabled = true;
        });
        await syncXpFullPushSchedule({ ...state, settings: { ...state.settings, notificationsEnabled: true } }, true);
        setExportNotice(isPushSnapshotSynced({ ...state, settings: { ...state.settings, notificationsEnabled: true } }) ? "Đã đăng ký và đồng bộ lịch thông báo." : "Đã đăng ký; lịch thông báo chưa đồng bộ, sẽ thử lại khi có kết nối.");
        loadPushDiagnostics();
      } else {
        setNotice("Không thể bật thông báo. Hãy kiểm tra kết nối và thử lại.");
        onUpdateState((draft) => {
          draft.settings.notificationsEnabled = false;
        });
        setExportNotice(null);
        return;
      }
    } else {
      onUpdateState((draft) => {
        draft.settings.notificationsEnabled = false;
      });
      await syncXpFullPushSchedule({ ...state, settings: { ...state.settings, notificationsEnabled: false } }, true);
      setExportNotice("Đã tắt thông báo thiết bị.");
      loadPushDiagnostics();
    }
    setTimeout(() => setExportNotice(null), 4000);
  };

  const handleTestBackgroundPush = async () => {
    soundManager.playClick();
    setIsTestingPush(true);
    setExportNotice("Đang gửi thông báo thử…");
    try {
      const result = await sendTestServerPush();
      if (result.success) {
        setExportNotice(`Thành công: ${result.message}`);
      } else {
        setExportNotice(`Thất bại: ${result.message}`);
      }
      loadPushDiagnostics();
    } catch (err: any) {
      setExportNotice(`Lỗi: ${err.message}`);
    } finally {
      setIsTestingPush(false);
      setTimeout(() => setExportNotice(null), 5000);
    }
  };

  const handleScheduleBackgroundPush = async () => {
    if (isSchedulingPush || !serverPushEnabled || !state.settings.notificationsEnabled) return;
    soundManager.playClick();
    setIsSchedulingPush(true);
    setScheduledPushNotice('Đang lên lịch trên máy chủ...');
    try {
      const result = await scheduleTestServerPush();
      setScheduledPushNotice(result.message);
      void loadPushDiagnostics();
    } finally { setIsSchedulingPush(false); }
  };

  const handleExport = async () => {
    soundManager.playClick();
    try {
      const json = await localGameRepository.export();
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `quan-lo-save-${new Date().toISOString().replaceAll(':', '-')}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setExportNotice('Đã tạo bản sao lưu. Hãy giữ tệp gốc trong thư mục tải xuống.');
    } catch (err) { setExportNotice(err instanceof Error ? err.message : 'Không thể xuất dữ liệu.'); }
  };

  const handleImport = () => {
    soundManager.playClick();
    if (!importJson.trim()) return;
    try {
      parseTransfer(importJson);
      setConfirmation({ kind: "import", json: importJson });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Không thể đọc bản sao lưu.");
    }
  };

  const confirmDataChange = async () => {
    if (!confirmation || importing) return;
    if (confirmation.kind === "reset") {
      setConfirmation(null);
      onResetGame();
      return;
    }
    setImporting(true);
    try {
      await localGameRepository.import(confirmation.json);
      window.location.reload();
    } catch (err) {
      setImporting(false);
      setConfirmation(null);
      setNotice(err instanceof Error ? err.message : "Không thể nhập dữ liệu.");
    }
  };

  const handleManualUpdate = async () => {
    soundManager.playClick();
    if (isUpdatingApp) return;

    setIsUpdatingApp(true);
    setUpdateNotice("Đang sao lưu tiến trình, xoá cache và tải phiên bản mới nhất...");

    await performAppUpdate({
      currentState: state,
      onStateChange: (updateState) => {
        if (updateState.status === "backing-up") {
          setUpdateNotice("Đang sao lưu tiến trình...");
        } else if (updateState.status === "installing") {
          setUpdateNotice("Đang tải phiên bản mới...");
        } else if (updateState.status === "reloading") {
          setUpdateNotice("Đang hoàn tất cập nhật...");
        } else if (updateState.status === "error") {
          setIsUpdatingApp(false);
          setUpdateNotice(updateState.message);
        }
      },
    });
  };

  const handleRedeemCoupon = (codeToRedeem?: string) => {
    soundManager.playClick();
    const input = (codeToRedeem !== undefined ? codeToRedeem : couponInput).trim();
    if (!input) {
      setCouponNotice({ message: "Vui lòng nhập mã coupon.", type: "error" });
      return;
    }

    // Evaluate redemption against a snapshot clone of current state
    const draftClone = JSON.parse(JSON.stringify(state)) as GameState;
    const result = redeemCoupon(draftClone, input);

    if (!result.success) {
      setCouponNotice({ message: result.message, type: "error" });
      return;
    }

    // Commit state mutation to main game store
    onUpdateState((draft) => {
      redeemCoupon(draft, input);
    });

    setCouponInput("");
    setCouponNotice({ message: result.message, type: "success" });
  };

  return (
    <ArchiveScene rankIndex={state.progression.currentRankIndex} variant="dossier" reducedMotion={state.settings.reducedMotion} className="command-screen personnel-command-screen w-full max-w-lg mx-auto p-4 select-none pb-28 space-y-4">
      <CommandHeader
        title="Hồ sơ và cài đặt"
        subtitle="Thông tin cá nhân và dữ liệu trò chơi"
        icon={<User />}
      />

      {/* Profile HUD Card */}
      <CoreMaterialPanel material="dossier" className="command-panel personnel-record theme-card-accent relative rounded-2xl bg-gradient-to-b from-slate-900/90 via-slate-900/60 to-slate-950/80 border p-4 shadow-2xl backdrop-blur-md overflow-hidden">
        {/* Glow corner */}
        <div className="theme-corner-glow absolute top-0 right-0 w-32 h-32 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-4 relative z-10">
          {/* Avatar button */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setProfileModal("avatar");
            }}
            className="theme-focus relative group transition-transform hover:scale-105 rounded-full focus:outline-none"
            title="Đổi ảnh đại diện"
          >
            <Avatar seed={state.player.avatarSeed} size={72} />
            <div className="theme-text-accent absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-xs font-bold">
              Sửa
            </div>
          </button>

          {/* Player details */}
          <div className="flex-1">
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="theme-input bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-sm text-slate-100 font-bold focus:outline-none"
                  maxLength={20}
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  className="theme-button-primary theme-focus p-1.5 rounded-lg font-bold text-xs focus:outline-none"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-100 tracking-wide">
                  {state.player.displayName}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsEditingName(true)}
                  className="theme-text-accent theme-focus text-xs font-semibold underline rounded focus:outline-none"
                >
                  Sửa
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 mt-1">
              <span className="theme-badge text-xs font-semibold px-2 py-0.5 rounded-full border">
                {currentRank.displayName}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 mt-1">
              Tham gia: {new Date(state.player.createdAt).toLocaleDateString("vi-VN")}
            </p>
          </div>
        </div>
      </CoreMaterialPanel>

      <div className="ql-profile-switch" role="group" aria-label="Mục hồ sơ">
        {([["overview", "Tổng quan"], ["settings", "Cài đặt"], ["data", "Dữ liệu"]] as const).map(([id, label]) => (
          <button type="button" key={id} aria-pressed={section === id} aria-controls={`profile-${id}`}
            onClick={() => { soundManager.playClick(); setSection(id); }}>
            {label}
          </button>
        ))}
      </div>

      <section id="profile-overview" className="ql-profile-pane space-y-4" hidden={section !== "overview"}>
        {/* Stats Bento Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="tactical-card bg-slate-900/60 border border-slate-800 p-3.5 rounded-2xl flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Tổng XP tích lũy</span>
              <Zap className="theme-icon-accent w-4 h-4" />
            </div>
            <span className="theme-text-accent text-lg font-extrabold">
              {formatXp(state.progression.totalXpEarnedTicks)}
            </span>
          </div>

          <div className="tactical-card bg-slate-900/60 border border-slate-800 p-3.5 rounded-2xl flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Quân hàm đã qua</span>
              <Shield className="w-4 h-4 text-sky-400" />
            </div>
            <span className="text-lg font-extrabold text-sky-300">
              {state.progression.currentRankIndex + 1} / {RANK_STEPS.length}
            </span>
          </div>

          <div className="tactical-card bg-slate-900/60 border border-slate-800 p-3.5 rounded-2xl flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Chơi trực tiếp</span>
              <Clock className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-sm font-bold text-slate-200">
              {formatDuration(state.time.directOnlineTimeMs)}
            </span>
          </div>

          <div className="tactical-card bg-slate-900/60 border border-slate-800 p-3.5 rounded-2xl flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Thời gian ủy thác</span>
              <Clock className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="text-sm font-bold text-slate-200">
              {formatDuration(state.time.delegationTimeMs)}
            </span>
          </div>
        </div>

        {/* Coupon / Gift Code Section */}
        <div className="command-panel theme-card-accent bg-gradient-to-b from-slate-900/80 to-slate-950/90 border p-4 rounded-2xl space-y-3 shadow-xl backdrop-blur-md">
          <div className="theme-divider flex items-center justify-between border-b pb-2">
            <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
              <Gift className="theme-icon-accent w-4 h-4" />
              <span>Mã ưu đãi</span>
            </h3>
            <span className="text-[10px] font-semibold text-amber-400/80 uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
              Quà tặng
            </span>
          </div>

          <div className="space-y-2">
            {/* Tap-to-open Popup Trigger Bar */}
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setProfileModal("coupon");
              }}
              className="theme-focus theme-hover-border w-full flex items-center justify-between gap-3 bg-slate-950/90 hover:bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 transition-all group active:scale-[0.99] text-left shadow-inner focus:outline-none"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Tag className="theme-icon-accent w-4 h-4 shrink-0" />
                <span className="text-xs font-bold text-slate-400 group-hover:text-slate-200 tracking-wider truncate uppercase">
                  Đổi mã lấy quà
                </span>
              </div>
              <div className="theme-button-primary flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-lg text-xs font-black shadow transition-all">
                <Coins className="w-3.5 h-3.5" />
                <span>Nhập mã</span>
              </div>
            </button>

            {couponNotice && (
              <div
                className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                  couponNotice.type === "success"
                    ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                    : "bg-rose-950/60 border-rose-500/40 text-rose-300"
                }`}
              >
                {couponNotice.type === "success" ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Shield className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{couponNotice.message}</span>
              </div>
            )}
          </div>
        </div>

      </section>

      <section id="profile-settings" className="ql-profile-pane" hidden={section !== "settings"}>
        <div className="command-panel bg-slate-900/60 border border-slate-800 p-4 rounded-2xl space-y-4 shadow-lg">
          <h3 className="theme-divider font-bold text-sm text-slate-100 flex items-center gap-2 border-b pb-2">
            <Sparkles className="theme-icon-accent w-4 h-4" />
            <span>Cài đặt</span>
          </h3>

          <span className="technical-label">Âm thanh và hiển thị</span>

          {/* Audio Toggle */}
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-300 font-medium">Âm thanh trò chơi</span>
            <button
              type="button"
              aria-label="Âm thanh" aria-pressed={state.settings.soundEnabled}
              onClick={handleToggleSound}
              className={`theme-focus p-2 rounded-xl border transition-all flex items-center gap-2 focus:outline-none ${
                state.settings.soundEnabled
                  ? "theme-badge"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
            >
              {state.settings.soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>{serverPushEnabled ? "Bật" : "Bật · chờ máy chủ"}</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Tắt</span>
                </>
              )}
            </button>
          </div>

          {/* Reduced Motion Toggle */}
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-300 font-medium">Giảm chuyển động</span>
            <button
              type="button"
              aria-label="Giảm chuyển động" aria-pressed={state.settings.reducedMotion}
              onClick={handleToggleReducedMotion}
              className={`theme-focus p-2 rounded-xl border transition-all flex items-center gap-2 focus:outline-none ${
                state.settings.reducedMotion
                  ? "theme-badge"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>{state.settings.reducedMotion ? "Bật" : "Tắt"}</span>
            </button>
          </div>

          <div className="tactical-divider" aria-hidden="true" />
          <span className="technical-label">Thông báo</span>

          {/* Device Notifications Toggle & Testing */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <div className="flex flex-col">
                <span className="text-slate-300 font-medium">Thông báo trên thiết bị</span>
                <span className="text-[10px] text-slate-400">Nhắc khi đủ XP, cây chín hoặc máng ăn hết thức ăn nếu trình duyệt hỗ trợ.</span>
              </div>
              <button
                type="button"
                aria-label="Thông báo trên thiết bị" aria-pressed={state.settings.notificationsEnabled}
              onClick={handleToggleNotifications}
                className={`theme-focus p-2 rounded-xl border transition-all flex items-center gap-2 focus:outline-none ${
                  state.settings.notificationsEnabled
                    ? "theme-badge"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                {state.settings.notificationsEnabled ? (
                  <>
                    <Bell className="w-4 h-4" />
                    <span>{serverPushEnabled ? "Bật" : "Bật · chờ máy chủ"}</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-4 h-4" />
                    <span>Tắt</span>
                  </>
                )}
              </button>
            </div>

            {([['xpReady', 'Sẵn sàng thăng cấp'], ['cropReady', 'Cây có thể thu hoạch'], ['feedEmpty', 'Máng ăn hết thức ăn']] as const).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-3 text-sm py-1">
                <span>{label}</span>
                <input type="checkbox" className="accent-emerald-500" checked={state.settings.notificationPreferences?.[key] !== false}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    onUpdateState(draft => {
                      draft.settings.notificationPreferences = { xpReady: true, cropReady: true, feedEmpty: true, ...draft.settings.notificationPreferences, [key]: checked };
                    });
                  }} />
              </label>
            ))}
            {(
              <div className="pt-1.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isTestingPush || isSchedulingPush || !serverPushEnabled || !state.settings.notificationsEnabled}
                  onClick={handleTestBackgroundPush}
                  className="theme-button-secondary theme-focus flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 focus:outline-none"
                  title="Kiểm tra gửi thông báo nền qua Web Push server"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{isTestingPush ? "Đang gửi..." : "Kiểm tra Web Push nền"}</span>
                </button>

                <button
                  type="button"
                  disabled={isSchedulingPush || isTestingPush || !serverPushEnabled || !state.settings.notificationsEnabled}
                  onClick={handleScheduleBackgroundPush}
                  className="theme-button-secondary theme-focus flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 focus:outline-none"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isSchedulingPush ? 'Đang lên lịch...' : 'Test nền sau 1 phút'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!showDiagnostics) {
                      loadPushDiagnostics();
                    }
                    setShowDiagnostics(!showDiagnostics);
                  }}
                  className="py-1.5 px-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 text-sky-300 text-xs font-medium transition-colors"
                  title="Xem chẩn đoán chi tiết Web Push"
                >
                  <span>{showDiagnostics ? "Ẩn chi tiết" : "Tình trạng thông báo"}</span>
                </button>
              </div>
            )}

            <p className="text-xs text-slate-400">Lịch kiểm tra nền dự kiến gửi trong khoảng 1–2 phút theo chu kỳ máy chủ.</p>
            {scheduledPushNotice && <p className="text-sm text-sky-300" role="status">{scheduledPushNotice}</p>}
            {!serverPushEnabled && <p className="text-xs text-amber-300">{serverPushUnavailableMessage}</p>}
            {/* Web Push Diagnostic Inspector */}
            {showDiagnostics && (
              <div className="mt-2 p-3 rounded-xl bg-slate-950/90 border border-sky-900/60 space-y-1.5 text-[11px] text-slate-300 font-mono">
                <div className="flex items-center justify-between text-sky-400 font-bold border-b border-slate-800 pb-1">
                  <span>Tình trạng thông báo</span>
                  <button
                    type="button"
                    onClick={loadPushDiagnostics}
                    className="theme-text-accent theme-focus text-[10px] hover:underline flex items-center gap-1 rounded focus:outline-none"
                  >
                    <RefreshCw className="w-3 h-3" /> Làm mới
                  </button>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-400">Mã thiết bị:</span>
                  <span className="text-slate-200">{getDevicePushId() ? `${getDevicePushId().slice(0, 8)}...` : "Chưa có"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Push API hỗ trợ:</span>
                  <span className={isPushSupported() ? "text-emerald-400" : "text-rose-400"}>
                    {isPushSupported() ? "Có" : "Không"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Quyền trình duyệt:</span>
                  <span className={typeof Notification !== "undefined" && Notification.permission === "granted" ? "text-emerald-400" : "text-amber-400"}>
                    {typeof Notification === "undefined"
                      ? "Không hỗ trợ"
                      : Notification.permission === "granted"
                        ? "Đã cho phép"
                        : Notification.permission === "denied"
                          ? "Đã từ chối"
                          : "Chưa quyết định"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Máy chủ đăng ký:</span>
                  <span className={pushStatusData?.registered ? "text-emerald-400" : "text-amber-400"}>
                    {pushStatusData?.registered ? "Đã đăng ký (Cloudflare)" : "Chưa tìm thấy"}
                  </span>
                </div>

                <div>Máy chủ: {pushStatusData ? (pushStatusData.online ? 'Đang kết nối' : 'Chưa kết nối') : 'Chưa kiểm tra'}</div>
                <div className="border-t border-slate-800 pt-1.5 space-y-1">
                  <div className="text-sky-400 font-bold">Lịch chạy nền</div>
                  <div>Lần chạy gần nhất: {Number.isFinite(pushStatusData?.cron?.lastStartedAt) ? new Date(pushStatusData.cron.lastStartedAt).toLocaleString('vi-VN') : 'Chưa ghi nhận'}</div>
                  <div>Hoàn tất gần nhất: {Number.isFinite(pushStatusData?.cron?.lastCompletedAt) ? new Date(pushStatusData.cron.lastCompletedAt).toLocaleString('vi-VN') : 'Chưa ghi nhận'}</div>
                  <div>Ứng viên đến hạn: {pushStatusData?.cron?.lastCandidateCount ?? 'Chưa ghi nhận'}</div>
                  <div>Đã tiếp nhận: {pushStatusData?.cron?.lastClaimedCount ?? 'Chưa ghi nhận'}</div>
                  <div>Gửi thành công: {pushStatusData?.cron?.lastSuccessCount ?? 'Chưa ghi nhận'}</div>
                  <div>Lỗi Cron gần nhất: {!pushStatusData?.cron ? 'Chưa ghi nhận' : typeof pushStatusData.cron.lastErrorCode === 'string' && /^CRON_(D1_(RECOVERY|SELECT|CLAIM)_FAILED|DELIVERY_LOOP_FAILED|UNKNOWN_FAILURE)$/.test(pushStatusData.cron.lastErrorCode) ? pushStatusData.cron.lastErrorCode : 'Không có'}</div>
                </div>
                {pushStatusData?.intents?.map((intent: any) => (
                  <div key={intent.intent_key} className="border-t border-slate-800 pt-1.5 space-y-1">
                    <div>{intent.type}: {intent.status} · {new Date(intent.due_at).toLocaleString('vi-VN')}</div>
                    <div>Số lần thử (attempt_count): {Number.isInteger(intent.attempt_count) ? intent.attempt_count : 0}</div>
                    <div>Lần thử gần nhất (last_attempt_at): {Number.isFinite(intent.last_attempt_at) ? new Date(intent.last_attempt_at).toLocaleString('vi-VN') : 'Chưa thử'}</div>
                    <div>Lỗi gần nhất (last_error): {typeof intent.last_error === 'string' && /^(PUSH_PROVIDER_(?:[34][0-9]{2}|5XX)|PUSH_SEND_EXCEPTION|HTTP_[0-9]{1,3})$/.test(intent.last_error) ? intent.last_error : 'Không có'}</div>
                    <div>Mốc thử lại (retry_at): {Number.isFinite(intent.retry_at) ? new Date(intent.retry_at).toLocaleString('vi-VN') : 'Không có'}{intent.status === 'sent' || intent.status === 'canceled' ? ' · Không còn chờ gửi' : ''}</div>
                  </div>
                ))}

              </div>
            )}
          </div>

        </div>
      </section>

      <section id="profile-data" className="ql-profile-pane" hidden={section !== "data"}>
        <div className="command-panel p-4 space-y-3">
          <h3 className="font-extrabold">Sao lưu và cập nhật</h3>

          {/* Export / Import, Manual Update & Reset */}
          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            <details className="ql-version">
            <summary>Thông tin phiên bản</summary>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-2 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Bản dựng đang chạy:</span>
                <span className="theme-text-accent font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                  {getShortBuildId(APP_BUILD_ID)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Bản dựng đã cài:</span>
                <span className="font-mono text-[11px] text-emerald-400 font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                  {getShortBuildId(installedBuildId)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Bản mới trên máy chủ:</span>
                <span className="font-mono text-[11px] text-sky-300 font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                  {latestServerBuildId ? getShortBuildId(latestServerBuildId) : "Đang kiểm tra..."}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Bộ cập nhật nền:</span>
                <span className="font-semibold text-slate-200">{swState}</span>
              </div>
            </div>

            </details>
            {/* Manual Update Button */}
            <button
              type="button"
              disabled={isUpdatingApp}
              onClick={handleManualUpdate}
              className="theme-button-secondary theme-focus w-full py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-98 shadow-sm focus:outline-none"
            >
              <RefreshCw className={`theme-icon-accent w-4 h-4 ${isUpdatingApp ? "animate-spin" : ""}`} />
              <span>{isUpdatingApp ? "Đang cập nhật…" : "Tải phiên bản mới nhất"}</span>
            </button>

            {updateNotice && (
              <p className="theme-text-accent text-xs text-center font-medium animate-pulse">
                {updateNotice}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất dữ liệu</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setShowImportBox(!showImportBox);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Nhập dữ liệu</span>
              </button>
            </div>

            {showImportBox && (
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-700 space-y-2">
                <input type="file" accept=".json,application/json" aria-label="Chọn tệp sao lưu Quân Lộ" onChange={async (event) => {
                  setImportJson('');
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (file.size > TRANSFER_MAX_BYTES) { setNotice('Chọn tệp có dung lượng tối đa 20 MiB.'); return; }
                  try { setImportJson(await file.text()); } catch { setNotice('Không đọc được tệp này.'); }
                }} className="w-full text-xs text-slate-200" />
                <textarea
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                  placeholder="Hoặc dán dữ liệu sao lưu JSON…"
                  className="theme-input w-full h-20 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleImport}
                  className="w-full py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs"
                >
                  Kiểm tra bản sao lưu
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setConfirmation({ kind: "reset" })}
              className="danger-zone w-full py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors mt-3"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại tiến trình</span>
            </button>
          </div>
        </div>

      </section>

      {exportNotice && (
        <p role="status" className="ql-profile-notice">{exportNotice}</p>
      )}

      {confirmation && (
        <AppModal archetype="confirm" status="danger" labelledBy="data-change-title"
          layer="nested" closeOnEscape={!importing} onClose={() => !importing && setConfirmation(null)}>
          <OverlayHeader>
            <h2 id="data-change-title" className="modal-title">
              {confirmation.kind === "reset" ? "Đặt lại tiến trình?" : "Khôi phục bản sao lưu?"}
            </h2>
          </OverlayHeader>
          <OverlayBody>
            {confirmation.kind === "reset" ? (
              <p>Toàn bộ tiến trình trò chơi hiện tại sẽ bị đặt lại. Hãy lưu một bản sao nếu bạn muốn giữ tiến trình này.</p>
            ) : (
              <>
                <p>Bản sao lưu sẽ thay thế tiến trình hiện tại và dữ liệu các trò chơi có trong tệp. Hãy xuất dữ liệu hiện tại và đóng các thẻ Quân Lộ khác trước khi tiếp tục.</p>
                <p className="modal-copy">Tệp gốc và bản sao trước khi khôi phục được lưu trên thiết bị. Dữ liệu chưa hỗ trợ chỉ được giữ trong tệp gốc.</p>
              </>
            )}
          </OverlayBody>
          <OverlayFooter>
            <ModalButton variant="secondary" disabled={importing} onClick={() => setConfirmation(null)}>Hủy</ModalButton>
            <ModalButton variant="danger" disabled={importing} onClick={confirmDataChange}>
              {importing ? "Đang khôi phục…" : confirmation.kind === "reset" ? "Đặt lại" : "Khôi phục"}
            </ModalButton>
          </OverlayFooter>
        </AppModal>
      )}

      {notice && (
        <AppModal archetype="info" size="compact" layer="nested" status="warning"
          labelledBy="profile-notice" onClose={() => setNotice(null)}>
          <OverlayHeader><h2 id="profile-notice" className="modal-title">Thông báo</h2></OverlayHeader>
          <OverlayBody><p>{notice}</p></OverlayBody>
          <OverlayFooter><ModalButton variant="primary" onClick={() => setNotice(null)}>Đã hiểu</ModalButton></OverlayFooter>
        </AppModal>
      )}

      {/* Avatar Selection Modal */}
      {profileModal === "avatar" && (
        <AppModal size="compact" archetype="transaction"
          onClose={() => setProfileModal(null)}
          labelledBy="avatar-picker-title"
        >
          <OverlayHeader className="flex items-center justify-between">
            <h3 id="avatar-picker-title" className="modal-title min-w-0">Chọn ảnh đại diện</h3>
            <ModalButton variant="icon"
              type="button"
              onClick={() => setProfileModal(null)}
              aria-label="Đóng chọn ảnh đại diện"
              data-overlay-close
            >
              <X className="mx-auto h-4 w-4" />
            </ModalButton>
          </OverlayHeader>

          <OverlayBody>
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*"
              className="hidden"
            />

            {/* Custom Upload Button */}
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                fileInputRef.current?.click();
              }}
              className="modal-control theme-button-primary theme-focus w-full py-2.5 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 focus:outline-none"
            >
              <Upload className="w-4 h-4" />
              <span>Tải Ảnh Từ Thư Viện Về/Máy</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-800 w-full" />
              <span className="bg-slate-900 px-2 text-xs text-[var(--modal-muted)] font-semibold uppercase tracking-wider absolute">
                Hoặc Chọn Mẫu Mặc Định
              </span>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-4 gap-3 pt-2 pb-1">
              {AVATAR_SEEDS.map((seed) => (
                <button
                  key={seed}
                  type="button"
                  onClick={() => handleSelectAvatar(seed)}
                  className={`modal-control p-1 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                    state.player.avatarSeed === seed ? "modal-control theme-avatar-selected" : "modal-control "
                  }`}
                >
                  <Avatar seed={seed} size={54} />
                </button>
              ))}
            </div>
          </OverlayBody>

          <OverlayFooter>
            <ModalButton variant="ghost"
              type="button"
              onClick={() => setProfileModal(null)}
              className="w-full"
            >
              Hủy
            </ModalButton>
          </OverlayFooter>
        </AppModal>
      )}

      {/* Coupon / Gift Code Popup Modal */}
      {profileModal === "coupon" && (
        <AppModal size="compact" archetype="transaction"
          onClose={() => setProfileModal(null)}
          closeOnBackdrop
          labelledBy="coupon-modal-title"
        >
            {/* Modal Header */}
            <OverlayHeader className="theme-divider flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="theme-badge w-8 h-8 rounded-xl border flex items-center justify-center">
                  <Gift className="w-4 h-4" />
                </div>
                <div>
                  <h3 id="coupon-modal-title" className="modal-title">
                    Nhập mã ưu đãi
                  </h3>
                  <p className="modal-copy">
                    Nhận Vàng quà tặng từ mã sự kiện
                  </p>
                </div>
              </div>
              <ModalButton variant="icon"
                type="button"
                onClick={() => setProfileModal(null)}
                aria-label="Đóng nhập mã ưu đãi"
              >
                <X className="w-4 h-4" />
              </ModalButton>
            </OverlayHeader>

            {/* Input & Form */}
            <OverlayBody>
              <div>
                <label className="block text-xs font-bold uppercase text-[var(--modal-muted)] mb-1.5 tracking-wider">
                  Mã Quà tặng
                </label>
                <input
                  type="text"
                  autoFocus
                  data-overlay-autofocus
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    if (couponNotice) setCouponNotice(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleRedeemCoupon();
                    }
                  }}
                  placeholder="Đổi mã lấy quà"
                  className="theme-input theme-text-accent w-full bg-slate-950 border-2 border-slate-700/80 rounded-2xl px-4 py-3 text-base font-mono font-semibold uppercase tracking-widest placeholder:text-[var(--modal-muted)] placeholder:font-sans placeholder:text-xs placeholder:tracking-normal focus:outline-none transition-all text-center"
                  maxLength={30}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                />
              </div>

              {couponNotice && (
                <div
                  className={`p-3 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 transition-all ${
                    couponNotice.type === "success"
                      ? "bg-emerald-950/70 border-emerald-500/50 text-[var(--modal-success)]"
                      : "bg-rose-950/70 border-rose-500/50 text-[var(--modal-danger)]"
                  }`}
                >
                  {couponNotice.type === "success" ? (
                    <Check className="w-4 h-4 text-[var(--modal-success)] shrink-0" />
                  ) : (
                    <Shield className="w-4 h-4 text-[var(--modal-danger)] shrink-0" />
                  )}
                  <span className="leading-snug">{couponNotice.message}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setProfileModal(null)}
                  className="modal-control theme-focus flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-[var(--modal-text)] font-bold text-xs transition-all active:scale-95 focus:outline-none"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => handleRedeemCoupon()}
                  className="modal-control theme-button-primary theme-focus flex-[2] py-2.5 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 focus:outline-none"
                >
                  <Coins className="w-4 h-4" />
                  <span>XÁC NHẬN</span>
                </button>
              </div>
            </OverlayBody>
        </AppModal>
      )}
    </ArchiveScene>
  );
};
