"use client";

import {
  SITE_SETTING_DEFINITIONS,
  type SiteSettings,
} from "@mirai-gikai/shared/site-settings/definitions";
import { type FormEvent, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveSiteSettings } from "../../server/actions/save-site-settings";

type Props = {
  initialValues: SiteSettings;
};

export function SiteSettingsForm({ initialValues }: Props) {
  const idPrefix = useId();
  const [values, setValues] = useState<SiteSettings>(initialValues);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await saveSiteSettings(values);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("保存しました。公開サイトに反映されます");
      }
    } catch (error) {
      console.error("Save site settings error:", error);
      toast.error("保存に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {SITE_SETTING_DEFINITIONS.map((def) => {
        const id = `${idPrefix}-${def.key}`;
        const common = {
          id,
          value: values[def.key],
          disabled: isSubmitting,
          onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
          ) => setValues((prev) => ({ ...prev, [def.key]: e.target.value })),
        };
        return (
          <div key={def.key} className="space-y-2">
            {def.kind === "switch" ? (
              <label className="flex items-center gap-2" htmlFor={id}>
                <input
                  id={id}
                  type="checkbox"
                  checked={values[def.key] === "on"}
                  disabled={isSubmitting}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      [def.key]: e.target.checked ? "on" : "off",
                    }))
                  }
                />
                <span className="text-sm font-medium">{def.label}</span>
              </label>
            ) : (
              <Label htmlFor={id}>{def.label}</Label>
            )}
            {def.kind === "switch" ? null : def.kind === "textarea" ? (
              <Textarea
                {...common}
                rows={def.key === "site_name" ? 1 : 4}
                maxLength={def.maxLength}
              />
            ) : (
              <Input
                {...common}
                type="text"
                maxLength={def.maxLength}
                placeholder={def.allowEmpty ? "空にすると表示しません" : ""}
              />
            )}
            <p className="text-xs text-gray-500">{def.description}</p>
          </div>
        );
      })}
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "保存中..." : "保存"}
        </Button>
      </div>
    </form>
  );
}
