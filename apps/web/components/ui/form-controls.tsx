import * as React from "react"
import { Check, Upload } from "lucide-react"
import { cn } from "@/lib/utils"
import { buttonVariants } from "./button"

// Keep native form participation, validation and defaultChecked for ledger imports.
export function Checkbox({className,...props}: React.ComponentProps<"input">) {
  return <span className="check-control">
    <input {...props} type="checkbox" data-slot="checkbox"
      className={cn("rounded border border-input checked:bg-primary checked:text-primary-foreground",className)}/>
    <Check aria-hidden="true" size={14}/>
  </span>
}

export function FilePicker(props: React.ComponentProps<"input">) {
  const [name,setName]=React.useState("")
  return <span className="file-control">
    <input {...props} type="file" data-slot="input"
      onChange={event=>setName(event.currentTarget.files?.[0]?.name || "")}/>
    <span className={buttonVariants({variant:"secondary",size:"sm"})} aria-hidden="true">
      <Upload size={16}/>Chọn tệp
    </span>
    <span aria-live="polite">{name || "Chưa chọn tệp"}</span>
  </span>
}
