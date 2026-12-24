// Одноцветные линейные иконки интерфейса (currentColor, 24×24, stroke 1.8).
// Заменяют эмодзи в навигации и кнопках: единый вес и цвет в тёмной теме.
import React from 'react';

type P = { size?: number; className?: string };

const S = ({ size = 16, className, children }: P & { children: React.ReactNode }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

// Вкладка Game — хоккейная площадка
export const IconRink = (p: P) => (
  <S {...p}>
    <rect x="2.5" y="6" width="19" height="12" rx="6" />
    <path d="M12 6v12" />
    <circle cx="12" cy="12" r="2.4" />
  </S>
);

// Вкладка Season — столбчатая диаграмма
export const IconChart = (p: P) => (
  <S {...p}>
    <path d="M4 20h16" />
    <path d="M7.5 20v-7" />
    <path d="M12 20V6" />
    <path d="M16.5 20v-10" />
  </S>
);

// Вкладка Dashboard — спидометр
export const IconGauge = (p: P) => (
  <S {...p}>
    <path d="M4 17a8 8 0 1 1 16 0" />
    <path d="M12 17l3.6-5" />
    <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
  </S>
);

// Вкладка All seasons — кубок
export const IconTrophy = (p: P) => (
  <S {...p}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
    <path d="M8 5.5H5.5a3 3 0 0 0 2.6 4.4" />
    <path d="M16 5.5h2.5a3 3 0 0 1-2.6 4.4" />
    <path d="M12 13v4" />
    <path d="M8.5 20h7" />
    <path d="M10 17h4" />
  </S>
);

// Сезоны и команды — ползунки настроек
export const IconSliders = (p: P) => (
  <S {...p}>
    <path d="M4 7h9" />
    <path d="M17 7h3" />
    <circle cx="15" cy="7" r="2" />
    <path d="M4 17h3" />
    <path d="M11 17h9" />
    <circle cx="9" cy="17" r="2" />
  </S>
);

// Выход
export const IconPower = (p: P) => (
  <S {...p}>
    <path d="M12 3v8" />
    <path d="M7.4 6.2a7 7 0 1 0 9.2 0" />
  </S>
);

// Редактирование
export const IconPencil = (p: P) => (
  <S {...p}>
    <path d="M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z" />
    <path d="M13.6 7.4l3 3" />
  </S>
);

// Сохранить/готово
export const IconCheck = (p: P) => (
  <S {...p}>
    <path d="M5 12.5l4.5 4.5L19 6.5" />
  </S>
);

// Зеркало площадки
export const IconSwap = (p: P) => (
  <S {...p}>
    <path d="M4 8.5h15l-3.4-3.4" />
    <path d="M20 15.5H5l3.4 3.4" />
  </S>
);

// Фото
export const IconCamera = (p: P) => (
  <S {...p}>
    <path d="M4 8.5h3l1.5-2h7L17 8.5h3v10H4v-10Z" />
    <circle cx="12" cy="13" r="3" />
  </S>
);

// Печать
export const IconPrinter = (p: P) => (
  <S {...p}>
    <path d="M7 9V4h10v5" />
    <path d="M7 17H4V9h16v8h-3" />
    <rect x="7" y="14" width="10" height="6" rx="1" />
  </S>
);

// Только просмотр
export const IconEye = (p: P) => (
  <S {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.6" />
  </S>
);

// Вратарь (аватар по умолчанию) — щит
export const IconShield = (p: P) => (
  <S {...p}>
    <path d="M12 3.5l7 2.6v5.4c0 4.3-2.9 7.3-7 9-4.1-1.7-7-4.7-7-9V6.1l7-2.6Z" />
  </S>
);
