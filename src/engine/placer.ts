import type { BoardDesign, DemoCase, Keepout, Placement, SelectedModule } from "../domain/types";
import { rotatedSize } from "./geometry";

type Locale = "zh" | "en";

const roleByModule: Record<string, Record<Locale, string>> = {
  "esp32-devkit-v1": { zh: "主控居中，缩短到各接口的平均距离", en: "Place the MCU centrally to shorten average interface routes." },
  "lora-uart-ra02": { zh: "无线模块靠板边，天线朝外并保留 keepout", en: "Keep the radio near the board edge with its antenna facing outward and a reserved keepout." },
  "bme280-i2c-board": { zh: "传感器远离电源，并靠近外壳通风区域", en: "Keep the sensor away from power circuitry and near an enclosure vent." },
  "aht20-i2c-board": { zh: "传感器远离电源，并靠近外壳通风区域", en: "Keep the sensor away from power circuitry and near an enclosure vent." },
  sht31d: { zh: "温湿度传感器靠近外壳通风区域，远离电源热源", en: "Place the humidity sensor near enclosure airflow and away from power heat." },
  "sgp30-air-quality": { zh: "空气质量传感器靠右侧，给气流留空间", en: "Place the air-quality sensor near the right-side airflow opening." },
  "mini-gps-pa1010d": { zh: "GNSS 模块靠近板边和顶盖窗口，保留天线视野", en: "Place GNSS near a board edge and lid window to preserve antenna sky view." },
  "ds3231-rtc": { zh: "RTC 靠近低速 I2C 总线和日志模块，减少跨板走线", en: "Keep the RTC near the low-speed I2C bus and logging module." },
  "lsm6dsox-lis3mdl": { zh: "运动传感器靠近板中心，减少外壳边缘振动影响", en: "Keep the motion sensor near the board center to reduce edge vibration effects." },
  "tp4056-usb-c-charger": { zh: "充电模块靠近电池入口和可访问的板边", en: "Place the charger near the battery input and an accessible board edge." },
  "jst-ph-2pin": { zh: "电池座贴近底边，方便外部接线", en: "Place the battery connector near the bottom edge for cable access." },
  "qwiic-i2c-connector": { zh: "扩展口贴近右边缘", en: "Place the expansion connector along the right edge." },
  "oled-096-i2c": { zh: "OLED 放在上方，作为桌面设备的人机界面", en: "Place the OLED near the top for direct user visibility." },
  "oled-1-5in": { zh: "大屏幕靠上方，顶盖窗口直接对准显示区域", en: "Place the large display near the top and align it with the lid window." },
  "usb-c-5v-breakout": { zh: "USB-C 电源入口贴近左边缘", en: "Place the USB-C power input along the left edge." },
  "power-relay-featherwing": { zh: "继电器模块靠近外壳侧边，给外部负载端口留开槽空间", en: "Place the relay near an enclosure side for external load access." },
  "featherwing-adalogger": { zh: "microSD 记录模块靠近边缘，便于外壳开槽和取卡", en: "Place the microSD logger near an edge for card access." },
};

export function placementRole(moduleId: string, locale: Locale) {
  return roleByModule[moduleId]?.[locale] ?? (locale === "en" ? "Place automatically from module category and edge-access constraints." : "按模块类别和板边访问约束自动放置");
}

function defaultRole(moduleId: string) {
  return placementRole(moduleId, "en");
}

function clampInitial(module: SelectedModule["module"], placement: Placement, boardSize: { w: number; h: number }): Placement {
  const size = rotatedSize(module, placement);
  return {
    ...placement,
    x: Number(Math.min(boardSize.w - size.w / 2 - 1.8, Math.max(size.w / 2 + 1.8, placement.x)).toFixed(2)),
    y: Number(Math.min(boardSize.h - size.h / 2 - 1.8, Math.max(size.h / 2 + 1.8, placement.y)).toFixed(2)),
  };
}

export function placeModules(demoCase: DemoCase, selectedModules: SelectedModule[]): {
  placements: Placement[];
  keepouts: Keepout[];
} {
  const { w, h } = demoCase.boardSizeMm;
  const categoryCounts = new Map<string, number>();
  const nextCategoryIndex = (category: string) => {
    const index = categoryCounts.get(category) ?? 0;
    categoryCounts.set(category, index + 1);
    return index;
  };

  const sensorSlots = [
    { x: w - 19, y: 17 },
    { x: w - 19, y: h - 17 },
    { x: w * 0.62, y: 17 },
    { x: w * 0.62, y: h - 17 },
  ];
  const connectorSlots = [
    { x: w - 7, y: h * 0.5, rotation: 90 as Placement["rotation"] },
    { x: w - 7, y: h * 0.72, rotation: 90 as Placement["rotation"] },
    { x: w - 7, y: h * 0.28, rotation: 90 as Placement["rotation"] },
  ];

  const placements: Placement[] = selectedModules.map(({ module }) => {
    const categoryIndex = nextCategoryIndex(module.category);
    let placement: Placement;

    if (module.id === "esp32-devkit-v1") {
      placement = { moduleId: module.id, x: demoCase.id === "desktop-air-monitor" ? 18 : 22, y: h * 0.5, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "lora-uart-ra02") {
      placement = { moduleId: module.id, x: w * 0.54, y: h * 0.5, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "tp4056-usb-c-charger") {
      placement = demoCase.id === "long-range-env-node"
        ? { moduleId: module.id, x: 78, y: 48.5, rotation: 0, role: defaultRole(module.id) }
        : { moduleId: module.id, x: w - 18, y: h - 15, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "jst-ph-2pin") {
      placement = demoCase.id === "long-range-env-node"
        ? { moduleId: module.id, x: 94, y: 63, rotation: 0, role: defaultRole(module.id) }
        : { moduleId: module.id, x: w - 8, y: h - 8, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "bme280-i2c-board" || module.id === "aht20-i2c-board" || module.id === "sht31d" || module.id === "sgp30-air-quality") {
      const longRangeSlots = [
        { x: 81, y: 8 },
        { x: 79, y: 25.5 },
      ];
      const slot = demoCase.id === "long-range-env-node"
        ? longRangeSlots[Math.min(categoryIndex, longRangeSlots.length - 1)]
        : sensorSlots[Math.min(categoryIndex, sensorSlots.length - 1)];
      placement = { moduleId: module.id, x: slot.x, y: slot.y, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "qwiic-i2c-connector") {
      const slot = demoCase.id === "long-range-env-node"
        ? { x: 94, y: 45, rotation: 90 as Placement["rotation"] }
        : connectorSlots[Math.min(categoryIndex, connectorSlots.length - 1)];
      placement = { moduleId: module.id, ...slot, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "mini-gps-pa1010d") {
      placement = { moduleId: module.id, x: w - 18, y: 18, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "oled-096-i2c" || module.id === "oled-1-5in") {
      placement = { moduleId: module.id, x: w * 0.56, y: 17, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "usb-c-5v-breakout") {
      placement = { moduleId: module.id, x: 11, y: h * 0.5, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "power-relay-featherwing") {
      placement = { moduleId: module.id, x: w - 30, y: h - 20, rotation: 90, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "featherwing-adalogger") {
      placement = { moduleId: module.id, x: w * 0.56, y: h - 17, rotation: 90, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "ds3231-rtc") {
      placement = { moduleId: module.id, x: w * 0.42, y: h - 14, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    if (module.id === "lsm6dsox-lis3mdl") {
      placement = { moduleId: module.id, x: w * 0.52, y: h * 0.52, rotation: 0, role: defaultRole(module.id) };
      return clampInitial(module, placement, demoCase.boardSizeMm);
    }
    placement = { moduleId: module.id, x: w * (0.46 + categoryIndex * 0.08), y: h * (0.45 + categoryIndex * 0.06), rotation: 0, role: defaultRole(module.id) };
    return clampInitial(module, placement, demoCase.boardSizeMm);
  });

  const keepouts: Keepout[] = [];
  const lora = placements.find((placement) => placement.moduleId === "lora-uart-ra02");
  if (lora) {
    keepouts.push({
      label: "LoRa antenna keepout",
      x: Math.min(w - 30, lora.x + 13),
      y: Math.max(4, lora.y - 30),
      w: 28,
      h: 8,
    });
  }

  const sensor = placements.find((placement) =>
    ["sgp30-air-quality", "bme280-i2c-board", "sht31d", "aht20-i2c-board"].includes(placement.moduleId),
  );
  if (sensor) {
    keepouts.push({
      label: "Sensor airflow keepout",
      x: Math.min(w - 20, sensor.x + 7),
      y: Math.max(4, sensor.y - 8),
      w: 16,
      h: 16,
    });
  }

  const gnss = placements.find((placement) => placement.moduleId === "mini-gps-pa1010d");
  if (gnss) {
    keepouts.push({
      label: "GNSS sky-view keepout",
      x: Math.min(w - 26, gnss.x - 8),
      y: Math.max(4, gnss.y - 16),
      w: 24,
      h: 12,
    });
  }

  return { placements, keepouts };
}

export function getPlacement(design: Pick<BoardDesign, "placements">, moduleId: string): Placement {
  const placement = design.placements.find((item) => item.moduleId === moduleId);
  if (!placement) {
    throw new Error(`Placement not found: ${moduleId}`);
  }
  return placement;
}
