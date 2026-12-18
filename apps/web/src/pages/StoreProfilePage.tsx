import { Save, Sparkles } from "lucide-react";
import { STARTER_SEED_TEMPLATES, StoreProfileSchema, type StoreProfileRecord } from "@lingshu/shared";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { GlassCard } from "../components/glass/GlassCard";
import { GlassButton } from "../components/glass/GlassButton";
import { TextAreaField, TextField } from "../components/ui/Field";
import { PageHeader } from "../components/ui/PageHeader";
import { Switch } from "../components/ui/Switch";
import { useToast } from "../components/ui/Toast";
import { useCopy } from "../copy/useCopy";
import { newId, nowIso, scopedQuery } from "../db/dexie";
import { useStoreProfile } from "../db/useStoreProfile";
import { useAppearance } from "../theme/AppearanceContext";

interface StoreForm {
  storeName: string;
  businessCategory: string;
  sellingPointsText: string;
  promoOfferText: string;
  addressAndContact: string;
  autoInjectToPrompts: boolean;
}

const EMPTY_FORM: StoreForm = {
  storeName: "",
  businessCategory: "",
  sellingPointsText: "",
  promoOfferText: "",
  addressAndContact: "",
  autoInjectToPrompts: true
};

function toForm(profile: StoreProfileRecord): StoreForm {
  return {
    storeName: profile.storeName,
    businessCategory: profile.businessCategory,
    sellingPointsText: profile.sellingPoints.join("\n"),
    promoOfferText: profile.promoOfferText,
    addressAndContact: profile.addressAndContact,
    autoInjectToPrompts: profile.autoInjectToPrompts
  };
}

/** 店铺资料页（/store）：5 个字段 + 自动带上开关 + 示例填充，读写 lingshu_db.storeProfiles。 */
export function StoreProfilePage() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const { loading, profile } = useStoreProfile();
  const [form, setForm] = useState<StoreForm>(EMPTY_FORM);
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const query = useMemo(() => scopedQuery(), []);

  useEffect(() => {
    if (loading || hydrated) return;
    if (profile) setForm(toForm(profile));
    setHydrated(true);
  }, [loading, hydrated, profile]);

  const set = <K extends keyof StoreForm>(key: K, value: StoreForm[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const fillSample = () => {
    const sample = STARTER_SEED_TEMPLATES[0]?.storeSample;
    if (!sample) return;
    setForm({
      storeName: sample.storeName,
      businessCategory: sample.businessCategory,
      sellingPointsText: sample.sellingPoints.join("\n"),
      promoOfferText: sample.promoOfferText,
      addressAndContact: sample.addressAndContact,
      autoInjectToPrompts: true
    });
    toast(copy.store.sampleFilled, "info");
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.storeName.trim()) {
      toast(copy.store.nameRequired, "warning");
      return;
    }
    const record: StoreProfileRecord = {
      ...query.scope,
      storeProfileId: profile?.storeProfileId ?? newId("store"),
      storeName: form.storeName.trim(),
      businessCategory: form.businessCategory.trim(),
      sellingPoints: form.sellingPointsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 8),
      promoOfferText: form.promoOfferText.trim(),
      addressAndContact: form.addressAndContact.trim(),
      autoInjectToPrompts: form.autoInjectToPrompts,
      updatedAt: nowIso(),
      schemaVersion: 1
    };
    const checked = StoreProfileSchema.safeParse(record);
    if (!checked.success) {
      toast(checked.error.issues[0]?.message ?? copy.store.nameRequired, "warning");
      return;
    }
    setSaving(true);
    try {
      await query.putStoreProfile(record);
      toast(copy.store.saved, "success");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title={copy.store.title}
        subtitle={copy.store.subtitle}
        actions={
          <GlassButton icon={<Sparkles aria-hidden="true" size={18} />} onClick={fillSample}>
            {copy.store.fillSample}
          </GlassButton>
        }
      />
      <form onSubmit={onSubmit} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <GlassCard material="thick" className="ls-anim-rise flex flex-col gap-4">
          <div className={elderMode ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
            <TextField
              label={copy.store.nameLabel}
              placeholder={copy.store.namePlaceholder}
              value={form.storeName}
              maxLength={40}
              required
              onChange={(event) => set("storeName", event.target.value)}
            />
            <TextField
              label={copy.store.categoryLabel}
              placeholder={copy.store.categoryPlaceholder}
              value={form.businessCategory}
              maxLength={60}
              onChange={(event) => set("businessCategory", event.target.value)}
            />
          </div>
          <TextAreaField
            label={copy.store.pointsLabel}
            placeholder={copy.store.pointsPlaceholder}
            hint={copy.store.pointsHint}
            rows={4}
            value={form.sellingPointsText}
            onChange={(event) => set("sellingPointsText", event.target.value)}
          />
          <TextField
            label={copy.store.promoLabel}
            placeholder={copy.store.promoPlaceholder}
            value={form.promoOfferText}
            maxLength={120}
            onChange={(event) => set("promoOfferText", event.target.value)}
          />
          <TextField
            label={copy.store.addressLabel}
            placeholder={copy.store.addressPlaceholder}
            value={form.addressAndContact}
            maxLength={120}
            onChange={(event) => set("addressAndContact", event.target.value)}
          />
        </GlassCard>

        <div className="flex flex-col gap-4">
          <GlassCard material="regular" className="ls-anim-rise">
            <Switch
              checked={form.autoInjectToPrompts}
              onChange={(value) => set("autoInjectToPrompts", value)}
              label={copy.store.autoInjectLabel}
              description={copy.store.autoInjectHint}
            />
          </GlassCard>
          <GlassButton
            type="submit"
            variant="primary"
            size="lg"
            block
            loading={saving}
            icon={<Save aria-hidden="true" size={20} />}
          >
            {copy.store.save}
          </GlassButton>
        </div>
      </form>
    </>
  );
}
