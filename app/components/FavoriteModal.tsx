"use client";

import { useState } from "react";
import { NotificationSettings } from "../contexts/FavoritesContext";
import { ReminderFields, Sheet, Switch, primaryButton } from "./ui";

interface FavoriteModalProps {
  foodName: string;
  restaurantName: string;
  onConfirm: (notification: NotificationSettings) => void;
  onCancel: () => void;
  requestNotificationPermission: () => Promise<boolean>;
  notificationPermission: NotificationPermission | "default";
}

export default function FavoriteModal({
  foodName,
  restaurantName,
  onConfirm,
  onCancel,
  requestNotificationPermission,
  notificationPermission,
}: FavoriteModalProps) {
  const [wantNotifications, setWantNotifications] = useState(false);
  const [time, setTime] = useState("11:00");
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]); // Weekdays

  const handleDayToggle = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const handleConfirm = async () => {
    if (wantNotifications && notificationPermission !== "granted") {
      const granted = await requestNotificationPermission();
      if (!granted) {
        // Permission denied: still save the favorite, just without a reminder
        onConfirm({ enabled: false, time: "11:00", daysOfWeek: [1, 2, 3, 4, 5] });
        return;
      }
    }

    onConfirm({ enabled: wantNotifications, time, daysOfWeek: selectedDays });
  };

  return (
    <Sheet
      title="Add to favorites"
      subtitle={
        <>
          <span className="text-ink font-medium">{foodName}</span> · {restaurantName}
        </>
      }
      onClose={onCancel}
      footer={
        <button onClick={handleConfirm} className={`${primaryButton} w-full`}>
          Add to favorites
        </button>
      }
    >
      <div className="p-3 rounded-2xl bg-soft space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink">Remind me about this</span>
          <Switch
            checked={wantNotifications}
            onChange={() => setWantNotifications(!wantNotifications)}
            label="Reminder"
          />
        </div>
        {wantNotifications && (
          <ReminderFields
            time={time}
            days={selectedDays}
            onTimeChange={setTime}
            onDayToggle={handleDayToggle}
          />
        )}
      </div>
      {notificationPermission === "denied" && wantNotifications && (
        <p className="text-xs text-danger mt-2">
          Notifications are blocked in your browser. Enable them in browser settings.
        </p>
      )}
    </Sheet>
  );
}
