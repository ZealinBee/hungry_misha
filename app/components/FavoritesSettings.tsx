"use client";

import { useState } from "react";
import { useFavorites, FavoriteItem, NotificationSettings } from "../contexts/FavoritesContext";
import { BellIcon, CloseIcon, HeaderButton, HeartIcon, ReminderFields, Sheet, Switch } from "./ui";

export default function FavoritesSettings() {
  const [isOpen, setIsOpen] = useState(false);
  const {
    favorites,
    removeFavorite,
    updateNotification,
    favoritesCount,
    requestNotificationPermission,
    notificationPermission,
  } = useFavorites();

  const items = Array.from(favorites.values()).sort((a, b) => b.favoritedAt - a.favoritedAt);

  return (
    <>
      <HeaderButton label="Favorites" count={favoritesCount} onClick={() => setIsOpen(true)}>
        <HeartIcon />
      </HeaderButton>

      {isOpen && (
        <Sheet
          title="Favorites"
          subtitle="Days serving a favorite get a dot in the day picker."
          onClose={() => setIsOpen(false)}
        >
          {notificationPermission === "denied" && (
            <p className="text-xs text-danger mb-2">
              Notifications are blocked. Enable them in your browser settings to get reminders.
            </p>
          )}
          {items.length === 0 ? (
            <p className="text-sm text-muted py-8 text-center">
              No favorites yet. Tap the heart next to a dish you love.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <FavoriteRow
                  key={`${item.restaurantId}:${item.name.toLowerCase()}`}
                  item={item}
                  onRemove={() => removeFavorite(item.name, item.restaurantId)}
                  onUpdateNotification={(notification) =>
                    updateNotification(item.name, item.restaurantId, notification)
                  }
                  requestNotificationPermission={requestNotificationPermission}
                  notificationPermission={notificationPermission}
                />
              ))}
            </ul>
          )}
        </Sheet>
      )}
    </>
  );
}

function FavoriteRow({
  item,
  onRemove,
  onUpdateNotification,
  requestNotificationPermission,
  notificationPermission,
}: {
  item: FavoriteItem;
  onRemove: () => void;
  onUpdateNotification: (notification: NotificationSettings) => void;
  requestNotificationPermission: () => Promise<boolean>;
  notificationPermission: NotificationPermission | "default";
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { notification } = item;

  const handleToggleNotification = async () => {
    if (!notification.enabled && notificationPermission !== "granted") {
      const granted = await requestNotificationPermission();
      if (!granted) return;
    }
    onUpdateNotification({ ...notification, enabled: !notification.enabled });
  };

  const handleDayToggle = (day: number) => {
    const daysOfWeek = notification.daysOfWeek.includes(day)
      ? notification.daysOfWeek.filter((d) => d !== day)
      : [...notification.daysOfWeek, day].sort();
    onUpdateNotification({ ...notification, daysOfWeek });
  };

  return (
    <li className="py-3">
      <div className="flex items-center gap-1">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-ink">{item.name}</p>
          <p className="text-xs text-muted mt-0.5 truncate">{item.restaurantName}</p>
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          aria-label="Reminder settings"
          title="Reminder settings"
          className={`shrink-0 w-9 h-9 grid place-items-center rounded-full hover:bg-soft transition-colors ${
            notification.enabled ? "text-accent" : "text-faint"
          }`}
        >
          <BellIcon filled={notification.enabled} />
        </button>
        <button
          onClick={onRemove}
          aria-label={`Remove ${item.name} from favorites`}
          title="Remove"
          className="shrink-0 w-9 h-9 grid place-items-center rounded-full text-faint hover:bg-soft hover:text-danger transition-colors"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      </div>

      {isExpanded && (
        <div className="mt-3 p-3 rounded-2xl bg-soft space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-ink">Remind me about this</span>
            <Switch
              checked={notification.enabled}
              onChange={handleToggleNotification}
              label="Reminder"
            />
          </div>
          {notification.enabled && (
            <ReminderFields
              time={notification.time}
              days={notification.daysOfWeek}
              onTimeChange={(time) => onUpdateNotification({ ...notification, time })}
              onDayToggle={handleDayToggle}
            />
          )}
        </div>
      )}
    </li>
  );
}
