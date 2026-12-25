import { Bell, CheckCheck, Ticket, Zap, Leaf, ShieldCheck, Wallet, MessageSquare } from 'lucide-react';
import type { NotificationItem, PortalRole } from '../../types';

interface AlertsViewProps {
  role: PortalRole;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onMarkOneRead: (id: number) => void;
}

export function AlertsView({
  role,
  notifications,
  onMarkAllRead,
  onMarkOneRead,
}: AlertsViewProps) {
  const scoped = notifications.filter((n) => n.roleScope === role);
  const unreadCount = scoped.filter((n) => !n.isRead).length;

  const getIcon = (kind: NotificationItem['kind']) => {
    switch (kind) {
      case 'pickup':
        return <Ticket className="w-4.5 h-4.5 text-primary" />;
      case 'flash':
        return <Zap className="w-4.5 h-4.5 text-secondary" />;
      case 'kyc':
        return <ShieldCheck className="w-4.5 h-4.5 text-tertiary" />;
      case 'payout':
        return <Wallet className="w-4.5 h-4.5 text-primary" />;
      case 'sms':
        return <MessageSquare className="w-4.5 h-4.5 text-secondary" />;
      default:
        return <Leaf className="w-4.5 h-4.5 text-primary" />;
    }
  };

  return (
    <div className="space-y-5 pb-10 max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-on-surface tracking-tight">
            Alerts &amp; Updates
          </h1>
          <p className="text-xs text-on-surface-variant">
            {unreadCount > 0 ? `${unreadCount} unread updates` : 'You are all caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[40px] px-4 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4 text-primary" />
            Mark all read
          </button>
        )}
      </div>

      {scoped.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-2">
          <Bell className="w-9 h-9 text-outline mx-auto" />
          <p className="font-bold text-on-surface">No notifications right now</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {scoped.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onMarkOneRead(item.id)}
              className={`w-full text-left surface-card rounded-2xl p-4 flex items-start gap-3.5 transition-all hover:shadow-md ${
                item.isRead ? 'opacity-80' : 'border-l-4 border-l-secondary'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center shrink-0">
                {getIcon(item.kind)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-extrabold text-on-surface">{item.title}</p>
                  <span className="text-[11px] text-outline whitespace-nowrap shrink-0">
                    {item.timeLabel}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{item.body}</p>
              </div>
              {!item.isRead && (
                <span className="w-2.5 h-2.5 rounded-full bg-secondary mt-1.5 shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
