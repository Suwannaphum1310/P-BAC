import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        " p-4 text-popover-foreground rounded-xl",
        className
      )}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "flex justify-center pt-1 relative items-center mb-2",
        caption_label: "text-base font-bold text-[#8b0000] dark:text-slate-100",
        caption_dropdowns: "flex justify-center gap-1.5",
        dropdown:
          "rounded-md border border-border bg-popover text-popover-foreground px-2 py-1 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary",
        dropdown_month: "inline-flex items-center",
        dropdown_year: "inline-flex items-center",
        nav: "space-x-1 flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "outline" }),
          "h-8 w-8 bg-primary/10 text-[#8b0000] dark:bg-slate-800/80 dark:text-slate-100 p-0 hover:bg-[#8b0000] dark:hover:bg-primary hover:text-white border-[#8b0000]/30 dark:border-slate-700 transition-all duration-200",
        ),
        nav_button_previous: "absolute left-1",
        nav_button_next: "absolute right-1",
        table: "w-full border-collapse",
        head_row: "flex",
        head_cell: "text-[#8b0000] dark:text-[#FFD166] rounded-md w-10 font-bold text-xs uppercase",
        row: "flex w-full mt-1",
        cell: cn(
          "h-10 w-10 text-center text-sm p-0 relative rounded-lg",
          "[&:has([aria-selected])]:bg-primary/15",
          "focus-within:relative focus-within:z-20"
        ),
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "h-10 w-10 p-0 font-medium text-popover-foreground hover:bg-primary/20 hover:text-[#8b0000] dark:hover:text-white transition-all duration-200 rounded-lg aria-selected:opacity-100"
        ),
        day_range_end: "day-range-end",
        day_selected:
          "!bg-[#8b0000] dark:!bg-primary !text-white hover:!bg-[#6b0000] dark:hover:!bg-[#FFD166] hover:!text-white dark:hover:!text-slate-950 focus:!bg-[#8b0000] dark:focus:!bg-primary focus:!text-white font-bold shadow-lg",
        day_today:
          "bg-[hsl(51,100%,50%)] text-[#8b0000] dark:bg-amber-500/25 dark:text-amber-300 font-bold ring-2 ring-[#8b0000]/30 dark:ring-amber-400/50",
        day_outside:
          "day-outside !text-muted-foreground opacity-50 aria-selected:bg-primary/30 aria-selected:!text-muted-foreground",
        day_disabled: "!text-muted-foreground opacity-30",
        day_range_middle: "aria-selected:bg-primary/15 aria-selected:text-popover-foreground",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        IconLeft: () => <ChevronLeft className="h-5 w-5 text-current" />,
        IconRight: () => <ChevronRight className="h-5 w-5 text-current" />,
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
