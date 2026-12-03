const base = 'px-3 py-1.5 rounded-lg text-sm transition-colors touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed'
const styles = {
    primary: 'bg-sky-500 text-white hover:bg-sky-600',
    secondary: 'border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:text-sky-500 hover:border-sky-500',
    danger: 'bg-red-500 text-white hover:bg-red-600',
}

/** The button's look, for what can't be a Button: a link, or a button with its own props. */
export const buttonClass = (variant: keyof typeof styles = 'secondary') => `${base} ${styles[variant]}`

export default function Button({ text, onClick, disabled, variant = 'secondary', type = 'button' }: {
    text?: string
    onClick?: React.MouseEventHandler<HTMLButtonElement>
    disabled?: boolean
    variant?: 'primary' | 'secondary' | 'danger'
    type?: 'button' | 'submit' | 'reset'
}) {
    return (
        <button
            type={type}
            className={buttonClass(variant)}
            disabled={disabled}
            onClick={onClick}
        >
            {text}
        </button>
    )
}
