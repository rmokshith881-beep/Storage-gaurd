import React from "react"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "./toast"

interface ToastProps {
  id: string
  title?: string
  description?: string
  action?: React.ReactNode
}

function useToast() {
  const [toasts, setToasts] = React.useState<ToastProps[]>([])

  const toast = (message: string) => {
    const newToast: ToastProps = {
      id: Math.random().toString(),
      description: message,
    }
    setToasts((currentToasts) => [...currentToasts, newToast])
  }

  return { toast, toasts }
}

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }: ToastProps) {
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
