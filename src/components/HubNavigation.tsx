import { CommandMenuProvider } from "./core-visual/CommandMenuContext";
import React, { useState, useEffect } from "react";
import {
  Home,
  Target,
  Dices,
  Sprout,
  User,
  Compass,
  Shield,
  UserCheck,
  X,
  ChevronRight,
  Award,
  Crown,
  Contact,
  ScrollText,
  Shirt,
  BookOpen,
  Briefcase,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { TabType, GameState } from "../game/types";
import { soundManager } from "../game/audio";
import { getFarmAttentionState } from "../features/tang_gia/farmPresentation";
import { AppBottomSheet, ModalButton, OverlayBody, OverlayHeader } from "./overlay/AppOverlay";

type HubNavigationProps = {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isHidden?: boolean;
  gameState?: GameState | null;
};

export const HubNavigation: React.FC<HubNavigationProps> = ({
  activeTab,
  onSelectTab,
  isHidden = false,
  gameState = null,
}) => {
  const [isProfileHubOpen, setIsProfileHubOpen] = useState(false);
  const systemReduced = useReducedMotion();
  const [now, setNow] = useState<number>(() => Date.now());
  const reducedMotion = gameState?.settings.reducedMotion || !!systemReduced;

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  const farm = gameState?.farm;

  const hasTangGiaNotification = React.useMemo(() => {
    if (!farm) return false;
    return getFarmAttentionState(farm, now).shouldShowNavigationBadge;
  }, [farm, now]);

  if (isHidden) return null;

  const isProfileCategoryActive =
    activeTab === "profile" ||
    activeTab === "journey" ||
    activeTab === "ranks" ||
    activeTab === "medals" ||
    activeTab === "mastery" ||
    activeTab === "idCard" ||
    activeTab === "journal" ||
    activeTab === "uniform" ||
    activeTab === "duty" ||
    activeTab === "story";

  const mainTabs = [
    {
      id: "home" as TabType,
      label: "Trang chủ",
      icon: Home,
      isActive: activeTab === "home",
      onClick: () => {
        soundManager.playClick();
        onSelectTab("home");
      },
    },
    {
      id: "training" as TabType,
      label: "Huấn luyện",
      icon: Target,
      isActive: activeTab === "training",
      onClick: () => {
        soundManager.playClick();
        onSelectTab("training");
      },
    },
    {
      id: "entertainment" as TabType,
      label: "Giải trí",
      icon: Dices,
      isActive: activeTab === "entertainment",
      onClick: () => {
        soundManager.playClick();
        onSelectTab("entertainment");
      },
    },
    {
      id: "tang_gia" as TabType,
      label: "Tăng Gia",
      icon: Sprout,
      isActive: activeTab === "tang_gia",
      hasBadge: hasTangGiaNotification,
      onClick: () => {
        soundManager.playClick();
        onSelectTab("tang_gia");
      },
    },
    {
      id: "profile_hub" as const,
      label: "Hồ sơ",
      icon: User,
      isActive: isProfileCategoryActive || isProfileHubOpen,
      onClick: () => {
        soundManager.playClick();
        setIsProfileHubOpen((prev) => !prev);
      },
    },
  ];

  const profileMenuItems = [
    { id: "idCard", title: "Thẻ binh nghiệp", subtitle: "Thành tích cá nhân", icon: Contact },
    { id: "profile", title: "Cài đặt", subtitle: "Hồ sơ và sao lưu", icon: UserCheck },
    { id: "journey", title: "Hành trình", subtitle: "Bản đồ thăng cấp", icon: Compass },
    { id: "ranks", title: "Quân hàm", subtitle: "Tra cứu cấp bậc", icon: Shield },
    { id: "duty", title: "Công tác", subtitle: "Nhiệm vụ hiện tại", icon: Briefcase },
    { id: "uniform", title: "Quân phục", subtitle: "Lễ phục theo cấp", icon: Shirt },
    { id: "medals", title: "Huân chương", subtitle: "Bộ sưu tập", icon: Award },
    { id: "mastery", title: "Tinh thông", subtitle: "Tiến độ luyện tập", icon: Crown },
    { id: "journal", title: "Nhật ký", subtitle: "Dấu mốc đã qua", icon: ScrollText },
    { id: "story", title: "Cốt truyện", subtitle: "8 chương chiến dịch", icon: BookOpen },
  ] as const;

  const handleSelectProfileSubItem = (tabId: TabType) => {
    soundManager.playClick();
    setIsProfileHubOpen(false);
    onSelectTab(tabId);
  };

  return (
    <>
      {/* Bottom Main Navigation Bar */}
      <nav
        data-core-motion={reducedMotion ? "reduced" : undefined}
        data-app-navigation
        aria-label="Điều hướng chính"
        className="ql-dock fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)] select-none"
      >
        <div className="hub-navigation-bar max-w-lg mx-auto flex items-center justify-around px-2">
          {mainTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.isActive;

            return (
              <button
                key={tab.id}
                type="button"
                aria-current={tab.isActive ? "page" : undefined}
                onClick={tab.onClick}
                className="ql-dock__tab"
              >
                {isActive && (
                  <motion.span
                    aria-hidden="true"
                    layoutId="activeTabIndicator"
                    className="ql-dock__marker"
                    transition={reducedMotion ? { duration: 0 } : { duration: 0.28, ease: [0.2, 0.8, 0.3, 1] }}
                  />
                )}

                <div className="relative">
                  <Icon aria-hidden="true" strokeWidth={1.8} className={`w-5 h-5 ${isActive ? "scale-110" : ""}`} />
                  {tab.hasBadge && (
                    <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-slate-950 animate-pulse shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                  )}
                </div>

                <span className="ql-dock__label">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Hồ Sơ Hub Popup Sheet */}
      {isProfileHubOpen && (
        <CommandMenuProvider reducedMotion={reducedMotion}><AppBottomSheet archetype="info"
          onClose={() => setIsProfileHubOpen(false)}
          closeOnBackdrop
          labelledBy="profile-hub-title"
        >
          <OverlayHeader>
            <div className="flex items-center gap-3">
              <span className="ql-directory__icon"><User size={20} /></span>
              <div>
                <h2 id="profile-hub-title" className="modal-title">Hồ sơ quân vụ</h2>
                {gameState && <p className="modal-copy">{gameState.player.displayName}</p>}
              </div>
            </div>
            <ModalButton variant="icon" onClick={() => setIsProfileHubOpen(false)} aria-label="Đóng hồ sơ">
              <X size={18} />
            </ModalButton>
          </OverlayHeader>
          <OverlayBody className="grid ql-directory">
            {profileMenuItems.map(({ id, title, subtitle, icon: Icon }) => (
              <button key={id} type="button" aria-current={activeTab === id ? "page" : undefined}
                className="ql-directory__item" onClick={() => handleSelectProfileSubItem(id)}>
                <Icon size={21} aria-hidden="true" />
                <span><strong>{title}</strong><small>{subtitle}</small></span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            ))}
          </OverlayBody>
        </AppBottomSheet></CommandMenuProvider>
      )}
    </>
  );
};
