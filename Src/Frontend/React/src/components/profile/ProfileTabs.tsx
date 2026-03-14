// src/components/profile/ProfileTabs.tsx
// CHỈ CÓ 3 TABS: Công thức, Yêu thích, Điểm thưởng

import styles from '../../styles/profile/ProfileTabs.module.scss';

type TabType = 'recipes' | 'favorites' | 'checkpoint';

interface ProfileTabsProps {
    currentTab: TabType;
    onTabChange: (tab: TabType) => void;
}

export default function ProfileTabs({ currentTab, onTabChange }: ProfileTabsProps) {
    const tabs = [
        {
            id: 'recipes' as TabType,
            label: 'Công thức',
            icon: 'fa-utensils'
        },
        {
            id: 'favorites' as TabType,
            label: 'Yêu thích',
            icon: 'fa-heart'
        },
        {
            id: 'checkpoint' as TabType,
            label: 'Điểm thưởng',
            icon: 'fa-trophy'
        }
    ];

    return (
        <div className={styles.profileTabs}>
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    className={`${styles.profileTab} ${currentTab === tab.id ? styles.active : ''}`}
                    onClick={() => onTabChange(tab.id)}
                >
                    <i className={`fa-solid ${tab.icon}`}></i>
                    <span>{tab.label}</span>
                </button>
            ))}
        </div>
    );
}