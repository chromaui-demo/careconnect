import type { Meta, StoryObj } from '@storybook/react-native';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Card } from '../Card/Card';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily } from '../../tokens/tokens';
import { ListRow } from './ListRow';

const metaDate = { fontFamily: fontFamily.body, fontSize: 13, color: colors.textSecondary };

const meta = {
  title: 'Components/ListRow',
  component: ListRow,
  args: { title: 'Annual physical', subtitle: 'Dr. Priya Raman · Main Clinic', overline: 'Tue, Oct 14 · 9:30 AM' },
  decorators: [
    (Story) => (
      <Card padding="none">
        <Story />
      </Card>
    ),
  ],
} satisfies Meta<typeof ListRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Static: Story = { args: { last: true } };
export const Pressable: Story = { args: { onPress: () => {}, last: true } };
export const WithBadge: Story = {
  args: {
    onPress: () => {},
    last: true,
    trailing: (
      <Badge variant="prebooked" dot>
        Prebooked
      </Badge>
    ),
  },
};
export const WithAvatar: Story = {
  args: {
    title: 'Lab results follow-up',
    subtitle: 'Your A1C came back in range. No changes needed to your…',
    overline: undefined,
    leading: <Avatar name="Priya Raman" size="sm" />,
    trailing: <Badge variant="info">2 new</Badge>,
    onPress: () => {},
    last: true,
  },
};

/**
 * A message row: the date and the unread badge share the overline's line, so on a
 * 375pt phone the date never drops to a second line; a long name truncates instead.
 */
export const WithMeta: Story = {
  args: {
    title: 'Your lipid panel results',
    subtitle: 'Hi Alice, your fasting lipid panel is back. Your LDL cholesterol is 142 mg/dL…',
    overline: 'Dr. Maya Chen',
    meta: (
      <>
        <Text style={metaDate}>Dec 15</Text>
        <Badge variant="info">1 new</Badge>
      </>
    ),
    leading: <Avatar name="Maya Chen" size="md" />,
    onPress: () => {},
    last: true,
  },
};

/** CC-105: at 2x text the trailing badge moves under the wrapped text instead of squeezing it. */
export const LargeText: Story = {
  parameters: { fontScale: 2 },
  args: {
    onPress: () => {},
    last: true,
    trailing: (
      <Badge variant="prebooked" dot>
        Prebooked
      </Badge>
    ),
  },
};
