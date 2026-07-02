import React from 'react';
import { View } from 'react-native';
import {
  ALargeSmall, ArrowDown, ArrowDownLeft, ArrowLeftRight, ArrowUp, ArrowUpRight, Armchair, Baby,
  Banknote, Bell, BookOpen, Briefcase, Calendar, Camera, Car, ChartPie, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleCheck, Coins, CreditCard, DatabaseBackup, Delete, Dog, Download,
  Ellipsis, EyeOff, Gamepad2, Gift, Globe, GraduationCap, HandCoins, HeartPulse, History, House,
  Info, Landmark, Languages, Layers, Minus, MonitorSmartphone, Moon, Pause, Pencil, Percent,
  Phone, PiggyBank, Plane, Play, Plus, Repeat, Search, Settings, ShieldCheck, ShoppingBag, ShoppingCart,
  SlidersHorizontal, Smartphone, Sparkles, SunMedium, Tag, Target, Trash2, TreePalm, TrendingUp,
  TriangleAlert, Type, Undo2, Upload, Users, Utensils, Wallet, WalletCards, X,
} from 'lucide-react-native';
import { tint } from '@/theme/tokens';

type LucideIcon = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

/** Registry of every icon the app can render by its DB-stored name. */
const REGISTRY: Record<string, LucideIcon> = {
  ALargeSmall, ArrowDown, ArrowDownLeft, ArrowLeftRight, ArrowUp, ArrowUpRight, Armchair, Baby,
  Banknote, Bell, BookOpen, Briefcase, Calendar, Camera, Car, ChartPie, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleCheck, Coins, CreditCard, DatabaseBackup, Delete, Dog, Download,
  Ellipsis, EyeOff, Gamepad2, Gift, Globe, GraduationCap, HandCoins, HeartPulse, History, House,
  Info, Landmark, Languages, Layers, Minus, MonitorSmartphone, Moon, Pause, Pencil, Percent,
  Phone, PiggyBank, Plane, Play, Plus, Repeat, Search, Settings, ShieldCheck, ShoppingBag, ShoppingCart,
  SlidersHorizontal, Smartphone, Sparkles, SunMedium, Tag, Target, Trash2, TreePalm, TrendingUp,
  TriangleAlert, Type, Undo2, Upload, Users, Utensils, Wallet, WalletCards, X,
};

export interface IconProps {
  name: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Renders a lucide icon by its DB-stored name, falling back to Ellipsis. */
export function Icon({ name, size = 20, color = '#9CA3AF', strokeWidth = 2 }: IconProps) {
  const Cmp = REGISTRY[name] ?? Ellipsis;
  return <Cmp size={size} color={color} strokeWidth={strokeWidth} />;
}

export interface IconBadgeProps extends IconProps {
  /** Badge square size. */
  box?: number;
  radius?: number;
  background?: string;
}

/** Icon inside a tinted rounded square — the design's list-row glyph. */
export function IconBadge({ name, size = 20, color = '#3B82F6', box = 42, radius = 13, background, strokeWidth }: IconBadgeProps) {
  return (
    <View
      style={{
        width: box,
        height: box,
        borderRadius: radius,
        backgroundColor: background ?? tint(color),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} size={size} color={color} strokeWidth={strokeWidth} />
    </View>
  );
}
