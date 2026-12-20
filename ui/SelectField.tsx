"use client";
import { Check, ChevronDown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import s from "./select.module.css";

type Props = {
  label: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
};

export function SelectField({
  label,
  items,
  value,
  onChange,
  disabled,
  compact,
}: Props) {
  return (
    <Select<string>
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next != null) onChange(next);
      }}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label={label}
        className={s.trigger}
        data-compact={compact || undefined}
      >
        <SelectValue className={s.value} />
        <ChevronDown aria-hidden size={16} />
      </SelectTrigger>
      <SelectContent
        className={s.list}
        aria-label={label}
        align={compact ? "end" : "start"}
        sideOffset={4}
        collisionPadding={8}
        alignItemWithTrigger={false}
      >
        {items.map((item) => (
          <SelectItem className={s.item} value={item.value} key={item.value}>
            <span>{item.label}</span>
            <SelectItemIndicator className={s.check}>
              <Check aria-hidden size={16} />
            </SelectItemIndicator>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
