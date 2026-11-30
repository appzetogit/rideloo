import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  Loader2,
  Rocket,
  Save,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../../../shared/api/axiosInstance';

// NOTE: `name` keys below are the exact backend setting keys — DO NOT change them.
// Only labels/help/badges are presentation.

const BADGE_STYLES = {
  critical: 'bg-red-100 text-red-700',
  affects: 'bg-orange-100 text-orange-700',
  safe: 'bg-green-100 text-green-700',
};
const BADGE_LABELS = {
  critical: 'Critical',
  affects: 'Affects apps',
  safe: 'Safe',
};

const AMOUNT_FIELDS = [
  {
    name: 'driver_wallet_minimum_amount_to_get_an_order',
    label: 'Minimum wallet balance to receive rides',
    badge: 'critical',
    help: 'A driver can only accept rides while their wallet balance is at or above this value (a daily pass can waive it). Use 0 to allow any non-negative balance, or a negative value (e.g. -1000) to let drivers go into debt and still get rides. A high value here can silently stop many drivers.',
    placeholder: '0',
  },
  {
    name: 'minimum_amount_added_to_wallet',
    label: 'Minimum top-up amount',
    badge: 'safe',
    help: 'Smallest amount a driver can add from the wallet page. Does not affect rides.',
    placeholder: '500',
  },
  {
    name: 'minimum_wallet_amount_for_transfer',
    label: 'Minimum withdrawal amount',
    badge: 'safe',
    help: 'Smallest amount a driver can withdraw/transfer. Does not affect rides.',
    placeholder: '100',
  },
  {
    name: 'owner_wallet_minimum_amount_to_get_an_order',
    label: 'Owner minimum balance to get orders',
    badge: 'safe',
    help: 'Kept here for owner wallet rules. Does not affect regular drivers or riders.',
    placeholder: '100',
  },
  {
    name: 'joining_bonus_bike',
    label: 'Joining bonus — Bike',
    badge: 'affects',
    help: 'One-time amount credited to a new bike driver on approval (only when "Driver joining bonus" is ON). Set 0 to give nothing for this type.',
    placeholder: '100',
  },
  {
    name: 'joining_bonus_auto',
    label: 'Joining bonus — Auto',
    badge: 'affects',
    help: 'One-time amount credited to a new auto driver on approval (only when "Driver joining bonus" is ON). Set 0 to give nothing for this type.',
    placeholder: '100',
  },
  {
    name: 'joining_bonus_car',
    label: 'Joining bonus — Car',
    badge: 'affects',
    help: 'One-time amount credited to a new car driver on approval (only when "Driver joining bonus" is ON). Set 0 to give nothing for this type.',
    placeholder: '150',
  },
];

const SWITCH_FIELDS = [
  {
    name: 'show_wallet_feature_for_driver',
    label: 'Driver wallet system (ride gate)',
    badge: 'critical',
    help: 'Master switch for the driver wallet. Turning this OFF blocks EVERY driver from accepting any ride (server returns "Driver wallet is disabled by admin"). This is NOT how you hide the wallet in the app — use "Show wallet in apps" below for that. Keep this ON in normal operation.',
    confirmOn: 'off',
    confirmText:
      'STOP ALL RIDE ACCEPTANCE?\n\nTurning this OFF blocks EVERY driver from accepting rides across the whole platform. Riders will not get any drivers. Only do this to fully shut the service.\n\nContinue?',
  },
  {
    name: 'enable_wallet_transfer_driver',
    label: 'Driver withdrawals enabled',
    badge: 'affects',
    help: 'Lets drivers withdraw/transfer their wallet balance to a bank account. OFF → the Withdraw button is disabled in the driver app. Does not affect ride acceptance.',
  },
  {
    name: 'show_wallet_feature_for_owner',
    label: 'Owner wallet enabled',
    badge: 'safe',
    help: 'Owner wallet visibility. Does not affect regular drivers or riders.',
  },
  {
    name: 'enable_wallet_transfer_owner',
    label: 'Owner withdrawals enabled',
    badge: 'safe',
    help: 'Owner wallet withdrawals. Does not affect regular drivers or riders.',
  },
  {
    name: 'show_wallet_feature_on_mobile_app',
    label: 'Show wallet in apps (off = Coming soon)',
    badge: 'affects',
    help: 'Controls whether the wallet is visible in the driver and rider apps. OFF → both apps show a "Coming soon" screen and hide every wallet entry point (balance card, Add Money, drawer/profile wallet tiles). ON → the normal wallet is shown. This only changes visibility — it does NOT affect rides, cash collection, commission, or earnings.',
    confirmOn: 'off',
    confirmText:
      'Hide the wallet in both apps?\n\nDrivers and riders will see a "Coming soon" screen instead of the wallet and cannot top up. Rides and cash payments keep working normally. Use this while online top-ups (Razorpay) are not live.\n\nContinue?',
  },
  {
    name: 'enable_joining_bonus',
    label: 'Driver joining bonus',
    badge: 'affects',
    help: 'Gives a one-time bonus to a new driver when the admin approves them (amount per vehicle type set above). OFF → no joining bonus to anyone. This is real money credited to the driver wallet.',
    confirmOn: 'on',
    confirmText:
      'Start paying joining bonus?\n\nEvery newly approved driver will receive the bonus amount for their vehicle type (Bike/Auto/Car above). This is real money credited to their wallet.\n\nContinue?',
  },
];

const isEnabled = (value) => ['1', 'true', 'yes', 'on'].includes(String(value ?? '1').trim().toLowerCase());

const Badge = ({ badge }) => {
  if (!badge) return null;
  return (
    <span className={`ml-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${BADGE_STYLES[badge]}`}>
      {BADGE_LABELS[badge]}
    </span>
  );
};

const Stat = ({ label, value, tone = 'gray' }) => {
  const toneClass =
    tone === 'green'
      ? 'text-green-700 bg-green-50'
      : tone === 'red'
      ? 'text-red-700 bg-red-50'
      : tone === 'orange'
      ? 'text-orange-700 bg-orange-50'
      : 'text-gray-900 bg-gray-100';

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4">
      <p className="text-xs font-semibold text-gray-500">{label}</p>
      <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-bold ${toneClass}`}>{value}</p>
    </div>
  );
};

const AmountField = ({ field, value, onChange }) => (
  <label className="block rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
    <span className="text-sm font-bold text-gray-900">
      {field.label}
      <Badge badge={field.badge} />
    </span>
    <span className="mt-1 block text-xs font-medium leading-relaxed text-gray-500">{field.help}</span>
    <input
      type="number"
      name={field.name}
      value={value ?? ''}
      onChange={(event) => onChange(field.name, event.target.value)}
      placeholder={field.placeholder}
      className="mt-4 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-900 outline-none transition focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 focus:bg-white"
    />
  </label>
);

const SwitchField = ({ field, checked, onToggle }) => (
  <button
    type="button"
    onClick={() => onToggle(field.name)}
    className="flex w-full items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-sm hover:bg-gray-50 transition-colors"
  >
    <span>
      <span className="block text-sm font-bold text-gray-900">
        {field.label}
        <Badge badge={field.badge} />
      </span>
      <span className="mt-1 block text-xs font-medium leading-relaxed text-gray-500">{field.help}</span>
    </span>
    <span className={`relative flex items-center h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${checked ? 'bg-yellow-400' : 'bg-gray-300'}`}>
      <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </span>
  </button>
);

const WalletSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/general-settings/wallet');
      setSettings(res.data?.settings || res.settings || {});
    } catch (err) {
      console.error('Fetch error:', err);
      toast.error('Failed to load wallet settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const preview = useMemo(() => {
    const driverMinimum = Number(settings.driver_wallet_minimum_amount_to_get_an_order || 0);
    const sampleBalance = -47.55;

    return {
      driverMinimum,
      sampleBalance,
      canReceiveOrders: isEnabled(settings.show_wallet_feature_for_driver) && sampleBalance >= driverMinimum,
    };
  }, [settings]);

  const handleUpdate = async () => {
    try {
      setSaving(true);
      const response = await api.patch('/admin/general-settings/wallet', { settings });
      setSettings(response.data?.settings || response.settings || settings);
      toast.success('Wallet settings saved');
    } catch (err) {
      toast.error('Failed to save wallet settings');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (name, value) => {
    setSettings((prev) => ({ ...prev, [name]: value }));
  };

  const handleToggle = (name) => {
    const field = SWITCH_FIELDS.find((f) => f.name === name);
    const currentlyOn = isEnabled(settings[name]);
    const goingTo = currentlyOn ? 'off' : 'on';

    if (field?.confirmOn === goingTo && field.confirmText) {
      // Native confirm — zero layout risk, cannot break the page.
      if (!window.confirm(field.confirmText)) return;
    }

    setSettings((prev) => ({ ...prev, [name]: isEnabled(prev[name]) ? '0' : '1' }));
  };

  const applyLaunchMode = () => {
    const ok = window.confirm(
      'Apply Launch Mode?\n\n' +
        '• Wallet hidden in apps ("Coming soon")\n' +
        '• Driver joining bonus OFF\n' +
        '• Driver wallet system (ride gate) kept ON — rides keep working\n\n' +
        'Note: commission is set per vehicle on the Set Price page — set it to 0 there separately for a commission-free launch.\n\n' +
        'You can revert anytime. Continue?',
    );
    if (!ok) return;

    setSettings((prev) => ({
      ...prev,
      show_wallet_feature_on_mobile_app: '0',
      enable_joining_bonus: '0',
      show_wallet_feature_for_driver: '1',
    }));
    toast('Launch Mode applied in the form — press Save to apply.', { icon: '🚀' });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 className="h-10 w-10 animate-spin text-gray-900" />
      </div>
    );
  }

  const ridesOn = isEnabled(settings.show_wallet_feature_for_driver);
  const walletShown = isEnabled(settings.show_wallet_feature_on_mobile_app);
  const bonusOn = isEnabled(settings.enable_joining_bonus);

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 lg:p-6 font-sans">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
            <span>App Settings</span>
            <ChevronRight size={14} />
            <span className="text-gray-900">Wallet Settings</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Wallet Settings</h1>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            onClick={applyLaunchMode}
            type="button"
            className="flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-5 text-sm font-bold text-gray-900 shadow-sm transition-colors hover:bg-gray-50"
          >
            <Rocket size={16} />
            Launch mode
          </button>
          <button
            onClick={handleUpdate}
            disabled={saving}
            className="flex h-11 w-full sm:w-auto min-w-[120px] items-center justify-center gap-2 rounded-lg bg-yellow-400 px-6 text-sm font-bold text-black shadow-sm transition-colors hover:bg-yellow-500 disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Current app state — read-only glance */}
      <div className="mb-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <p className="text-sm font-bold text-gray-900">Current app state</p>
        <p className="mt-1 text-xs text-gray-500">What riders and drivers experience right now, based on the saved settings.</p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat
            label="Rides"
            value={ridesOn ? 'ON — drivers can accept' : 'BLOCKED — no ride acceptance'}
            tone={ridesOn ? 'green' : 'red'}
          />
          <Stat
            label="Wallet in apps"
            value={walletShown ? 'Shown' : 'Hidden ("Coming soon")'}
            tone={walletShown ? 'green' : 'orange'}
          />
          <Stat
            label="Joining bonus"
            value={bonusOn ? 'ON — paid on approval' : 'OFF — no bonus'}
            tone={bonusOn ? 'green' : 'gray'}
          />
        </div>
        <p className="mt-3 text-[11px] font-medium text-gray-400">
          Commission (platform cut per ride) is set per vehicle on the Set Price page, not here.
        </p>
      </div>

      {/* Never-mix warning */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-600" />
        <p className="text-xs font-medium leading-relaxed text-red-800">
          <span className="font-bold">"Driver wallet system (ride gate)" and "Show wallet in apps" are different.</span>{' '}
          To hide the wallet in the apps, use <span className="font-bold">Show wallet in apps</span>. Never turn off the
          ride gate to hide the wallet — it stops ALL rides across the platform.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.25fr_0.75fr] pb-10">
        <section className="space-y-6">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-900">
                <Wallet size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Amounts</h2>
                <p className="text-xs text-gray-500">These numbers directly control driver wallet behavior.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {AMOUNT_FIELDS.map((field) => (
                <AmountField key={field.name} field={field} value={settings[field.name]} onChange={handleChange} />
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Feature Controls</h2>
                <p className="text-xs text-gray-500">Switch wallet features on or off without touching code.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {SWITCH_FIELDS.map((field) => (
                <SwitchField key={field.name} field={field} checked={isEnabled(settings[field.name])} onToggle={handleToggle} />
              ))}
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-gray-900">Driver Preview</p>
            <div className="mt-4 rounded-2xl bg-yellow-50 p-5 text-gray-900 border border-yellow-100">
              <p className="text-xs font-semibold text-gray-600">Sample Wallet Balance</p>
              <h3 className="mt-2 text-3xl font-black">₹{preview.sampleBalance.toFixed(2)}</h3>
              <p className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-bold ${preview.canReceiveOrders ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {preview.canReceiveOrders ? 'Ready for orders' : 'Top up to receive orders'}
              </p>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3">
              <Stat label="Driver Order Minimum" value={`₹${preview.driverMinimum.toFixed(2)}`} tone="green" />
              <Stat label="Driver Wallet" value={isEnabled(settings.show_wallet_feature_for_driver) ? 'Enabled' : 'Disabled'} />
              <Stat label="Driver Transfer" value={isEnabled(settings.enable_wallet_transfer_driver) ? 'Enabled' : 'Disabled'} />
            </div>
          </div>

          <div className="rounded-2xl border border-yellow-100 bg-yellow-50/50 p-5">
            <p className="text-sm font-bold text-yellow-900">How driver control works</p>
            <p className="mt-2 text-xs font-medium leading-relaxed text-yellow-800">
              The driver wallet page reads these settings from the backend. Top-up minimum is enforced by the API, and order eligibility uses the driver minimum balance. Changes take effect within about 30 seconds (settings cache).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WalletSettings;
