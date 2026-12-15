
type Props = {
    id: string,
    message?: string
}

export function FieldError({id, message}: Props) {

    if (!message) return null;

    return (
        <p id={id} role="alert" className="text-sm text-red-600 dark:text-red-400">
            {message}
        </p>
    );
}
