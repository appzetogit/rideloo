import mongoose from 'mongoose';

const adminBusinessSettingSchema = new mongoose.Schema(
  {
    scope: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
    },
    general: { type: mongoose.Schema.Types.Mixed, default: {} },
    customization: { type: mongoose.Schema.Types.Mixed, default: {} },
    transport_ride: { type: mongoose.Schema.Types.Mixed, default: {} },
    bid_ride: { type: mongoose.Schema.Types.Mixed, default: {} },
    user_home_settings: { type: mongoose.Schema.Types.Mixed, default: {} },
    subscription: { type: mongoose.Schema.Types.Mixed, default: { mode: 'commissionOnly' } },
    // Driver subscription / earning-mode config (subscription_mode: off | both |
    // subscription_only, plus pass rules). Must be a declared path, otherwise the
    // generic settings update (updateGeneralSettings) skips it via schema.path()
    // and the admin "Driver Subscription" page saves silently no-op.
    driver_subscription: { type: mongoose.Schema.Types.Mixed, default: {} },
    referral: {
      type: mongoose.Schema.Types.Mixed,
      default: {
        driver: {
          enabled: false,
          type: 'instant_referrer',
          amount: 0,
        },
        user: {
          enabled: false,
          type: 'instant_referrer',
          amount: 0,
        },
      },
    },
  },
  {
    timestamps: true,
    minimize: false, // Ensure empty objects are stored
  },
);

export const AdminBusinessSetting =
  mongoose.models.TaxiAdminBusinessSetting || mongoose.model('TaxiAdminBusinessSetting', adminBusinessSettingSchema);
