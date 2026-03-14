interface PagePlaceholderProps {
    title: string;
    description?: string;
    actions?: React.ReactNode;
    children?: React.ReactNode;
}

const PagePlaceholder = ({ title, description, actions, children }: PagePlaceholderProps) => {
    return (
        <div style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '2rem',
            border: '1px solid #eee',
            boxShadow: '0 6px 24px rgba(15, 23, 42, 0.06)'
        }}>
            <div style={{ marginBottom: '1rem' }}>
                <h1 style={{ margin: 0, fontSize: '2rem', color: '#1C1917' }}>{title}</h1>
                {description && (
                    <p style={{ marginTop: '0.5rem', color: '#57534E' }}>{description}</p>
                )}
            </div>

            {actions && (
                <div style={{ marginBottom: '1.5rem' }}>
                    {actions}
                </div>
            )}

            {children || (
                <div style={{ color: '#78716C' }}>
                    <p>Chức năng đang được triển khai. Vui lòng quay lại sau ✨</p>
                </div>
            )}
        </div>
    );
};

export default PagePlaceholder;
