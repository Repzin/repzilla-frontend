import { useState, type ReactNode } from 'react';
import {
  Building2,
  ClipboardList,
  Home,
  Plus,
  Search,
  Settings,
  Users,
  Bell,
  Zap,
} from 'lucide-react';
import {
  AppHeader,
  Avatar,
  Banner,
  Button,
  Card,
  Checkbox,
  ChipGroup,
  CodeField,
  ConfirmDialog,
  Dialog,
  DescriptionDetail,
  DescriptionList,
  DescriptionTerm,
  Dock,
  DockItem,
  EmptyState,
  ErrorState,
  Fab,
  Hero,
  IconButton,
  ListGroup,
  ListRow,
  Logo,
  MiniStat,
  Modal,
  MoneyField,
  PageHeader,
  Pagination,
  PhoneField,
  PinnedActionBar,
  ProgressBar,
  RadioGroup,
  RoleChip,
  Section,
  SegmentedControl,
  Select,
  Sheet,
  Sidebar,
  SidebarItem,
  Skeleton,
  Spinner,
  StatTile,
  StatusBadge,
  Stepper,
  SupportBar,
  TBody,
  THead,
  Table,
  Td,
  TextArea,
  TextField,
  Th,
  ThemeToggle,
  Tr,
  UnderlineTabs,
  Wordmark,
  toast,
  type CodeStatus,
  type StatusTone,
} from '@repzin/ui';

const STEPS = ['Business', 'Owner', 'Branch', 'Review'];
const TONES: StatusTone[] = ['pending', 'active', 'suspended', 'rejected', 'neutral'];
const link = <a href="#playground" />;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Section title={title}>
      <Card className="flex flex-col gap-4">{children}</Card>
    </Section>
  );
}

const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-3">{children}</div>
);

export default function Playground() {
  const [overlay, setOverlay] = useState<
    'dialog' | 'sheet' | 'modal' | 'confirm' | 'danger' | null
  >(null);
  const [pending, setPending] = useState(false);
  const [step, setStep] = useState(2);
  const [seg, setSeg] = useState('week');
  const [chip, setChip] = useState('all');
  const [tab, setTab] = useState('active');
  const [radio, setRadio] = useState('owner');
  const [page, setPage] = useState(2);
  const [code, setCode] = useState<CodeStatus>('available');
  const [nav, setNav] = useState('home');

  const close = () => setOverlay(null);

  return (
    <main className="min-h-dvh bg-canvas pb-32 text-ink">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 p-4 md:p-8">
        <PageHeader
          eyebrow="Dev only"
          title="UI kit."
          dim="Playground"
          actions={<ThemeToggle className="w-64" />}
        />

        <Group title="Buttons">
          <Row>
            {(
              [
                'primary',
                'secondary',
                'tonal',
                'back',
                'tonalAccent',
                'accent',
                'danger',
                'dangerTonal',
                'ghost',
              ] as const
            ).map((variant) => (
              <Button key={variant} variant={variant}>
                {variant}
              </Button>
            ))}
          </Row>
          <Row>
            <Button size="lg">Large</Button>
            <Button size="md">Medium</Button>
            <Button size="sm">Small</Button>
            <Button disabled>Disabled</Button>
            <Button loading>Saving</Button>
            <Button leadingIcon={<Plus aria-hidden />}>With icon</Button>
            <Button asChild variant="secondary">
              <a href="#playground">As link</a>
            </Button>
          </Row>
          <Row>
            <IconButton label="Notifications" dot>
              <Bell />
            </IconButton>
            <IconButton label="Settings">
              <Settings />
            </IconButton>
            <Fab label="Add">
              <Plus />
            </Fab>
            <Spinner />
          </Row>
        </Group>

        <Group title="Fields">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              label="Business name"
              placeholder="Kandy Lift Club"
              hint="Shown to your members."
            />
            <TextField
              label="Email"
              defaultValue="owner@example.com"
              error="Enter a valid email."
            />
            <TextField label="Read only" defaultValue="KLC-001" readOnly />
            <TextField
              label="Search"
              hideLabel
              placeholder="Search staff"
              leadingIcon={<Search />}
            />
            <PhoneField label="Phone" placeholder="77 000 0000" />
            <MoneyField label="Monthly price" placeholder="0.00" />
            <CodeField
              label="Business ID"
              status={code}
              message={
                code === 'available'
                  ? 'kandy-lift is free'
                  : code === 'taken'
                    ? 'Already taken'
                    : undefined
              }
              defaultValue="kandy-lift"
            />
            <Select label="Branch" defaultValue="kandy">
              <option value="kandy">Kandy</option>
              <option value="colombo">Colombo</option>
            </Select>
            <TextArea label="Notes" maxLength={200} hint="Optional" className="md:col-span-2" />
          </div>
          <Row>
            {(['idle', 'checking', 'available', 'taken', 'invalid', 'error'] as const).map((s) => (
              <Button
                key={s}
                size="sm"
                variant={code === s ? 'primary' : 'tonal'}
                onClick={() => setCode(s)}
              >
                {s}
              </Button>
            ))}
          </Row>
          <div className="grid gap-3 md:grid-cols-2">
            <Checkbox label="Send me product news" description="Monthly. Unsubscribe any time." />
            <RadioGroup
              legend="Role"
              value={radio}
              onValueChange={setRadio}
              options={[
                { value: 'owner', label: 'Owner' },
                { value: 'manager', label: 'Manager', description: 'Can edit branches' },
              ]}
            />
          </div>
        </Group>

        <Group title="Badges, banners and feedback">
          <Row>
            {TONES.map((tone) => (
              <StatusBadge key={tone} tone={tone} />
            ))}
            <RoleChip>Owner</RoleChip>
            <RoleChip kind="operator">Console</RoleChip>
            <RoleChip kind="brand">Owner</RoleChip>
          </Row>
          <div className="grid gap-3 md:grid-cols-2">
            <Banner tone="info" title="Heads up">
              Your application is being reviewed.
            </Banner>
            <Banner tone="success" title="Saved">
              Branch details updated.
            </Banner>
            <Banner tone="warning" title="Suspended">
              This business is read-only.
            </Banner>
            <Banner
              tone="danger"
              title="Something went wrong"
              action={
                <Button size="sm" variant="dangerTonal">
                  Retry
                </Button>
              }
            >
              We couldn't load staff.
            </Banner>
          </div>
          <Row>
            <Button variant="tonal" onClick={() => toast.success('Branch saved')}>
              Success toast
            </Button>
            <Button variant="tonal" onClick={() => toast.info('Invitation sent')}>
              Info toast
            </Button>
            <Button variant="tonal" onClick={() => toast.warning('Slow connection')}>
              Warning toast
            </Button>
            <Button
              variant="tonal"
              onClick={() => toast.error('Could not save', { reference: 'abc123' })}
            >
              Error toast
            </Button>
          </Row>
        </Group>

        <Group title="States">
          <div className="grid gap-4 md:grid-cols-3">
            <EmptyState
              title="No staff yet"
              description="Invite your first team member."
              action={<Button size="sm">Invite</Button>}
            />
            <ErrorState
              title="Couldn't load"
              message="Check your connection and try again."
              reference="trace-8f2c"
              onRetry={() => toast.info('Retrying')}
            />
            <div className="flex flex-col gap-3 p-6">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </div>
        </Group>

        <Group title="Hero, stats and progress">
          <Hero
            label="Applications"
            icon={<Zap />}
            split={
              <>
                <span>Pending · 3</span>
                <span>Active · 12</span>
              </>
            }
            cta={<Button variant="accent">Review applications</Button>}
          >
            <p className="font-display text-[56px] leading-none font-extrabold tracking-[-0.04em] tabular-nums">
              15
            </p>
          </Hero>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <StatTile label="Businesses" value="15" icon={<Building2 />} tone="lime" link={link} />
            <StatTile label="Pending" value="3" icon={<ClipboardList />} tone="amber" />
            <StatTile label="Operators" value="4" icon={<Users />} tone="violet" />
            <StatTile label="Suspended" value="1" icon={<Settings />} tone="coral" />
            <StatTile label="Branches" value="22" icon={<Home />} tone="blue" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <MiniStat label="Active" value="12" />
            <MiniStat label="Pending" value="3" />
            <MiniStat label="Rejected" value="0" />
          </div>
          <ProgressBar value={62} label="Setup progress" />
        </Group>

        <Group title="Lists, tabs and tables">
          <ListGroup>
            <ListRow
              leading={<Avatar name="Nimal Perera" />}
              title="Nimal Perera"
              subtitle="Owner"
              trailing={<StatusBadge tone="active" />}
            />
            <ListRow
              title="Settings"
              onPress={() => toast.info('Pressed')}
              leading={<Settings />}
            />
            <ListRow title="Link row" subtitle="Renders a router link" link={link} />
          </ListGroup>
          <DescriptionList>
            <DescriptionTerm>Business ID</DescriptionTerm>
            <DescriptionDetail>kandy-lift</DescriptionDetail>
            <DescriptionTerm>Phone</DescriptionTerm>
            <DescriptionDetail>+94 77 000 0000</DescriptionDetail>
          </DescriptionList>
          <UnderlineTabs
            label="Status"
            groupId="status"
            value={tab}
            tabs={[
              {
                key: 'active',
                label: 'Active',
                count: 12,
                link: <a href="#playground" onClick={() => setTab('active')} />,
              },
              {
                key: 'pending',
                label: 'Pending',
                count: 3,
                link: <a href="#playground" onClick={() => setTab('pending')} />,
              },
              {
                key: 'rejected',
                label: 'Rejected',
                link: <a href="#playground" onClick={() => setTab('rejected')} />,
              },
            ]}
          />
          <SegmentedControl
            label="Range"
            value={seg}
            onValueChange={setSeg}
            options={[
              { value: 'week', label: 'Week' },
              { value: 'month', label: 'Month' },
              { value: 'year', label: 'Year' },
            ]}
          />
          <ChipGroup
            label="Filter"
            value={chip}
            onValueChange={setChip}
            options={[
              { value: 'all', label: 'All' },
              { value: 'owner', label: 'Owners' },
              { value: 'staff', label: 'Staff' },
            ]}
          />
          <Table>
            <THead>
              <tr>
                <Th>Business</Th>
                <Th>Status</Th>
              </tr>
            </THead>
            <TBody>
              <Tr>
                <Td link={link}>Kandy Lift Club</Td>
                <Td>
                  <StatusBadge tone="active" />
                </Td>
              </Tr>
              <Tr>
                <Td link={link}>Galle Strength</Td>
                <Td>
                  <StatusBadge tone="pending" />
                </Td>
              </Tr>
            </TBody>
          </Table>
          <Pagination
            page={page}
            pageCount={5}
            onPageChange={setPage}
            labels={{ previous: 'Previous', next: 'Next', summary: (p, c) => `Page ${p} of ${c}` }}
          />
        </Group>

        <Group title="Stepper">
          <Stepper steps={STEPS} current={step} onStepClick={setStep} />
          <Row>
            {STEPS.map((name, i) => (
              <Button
                key={name}
                size="sm"
                variant={step === i + 1 ? 'primary' : 'tonal'}
                onClick={() => setStep(i + 1)}
              >
                {i + 1}
              </Button>
            ))}
          </Row>
        </Group>

        <Group title="Overlays">
          <Row>
            <Button variant="tonal" onClick={() => setOverlay('dialog')}>
              Dialog
            </Button>
            <Button variant="tonal" onClick={() => setOverlay('sheet')}>
              Sheet
            </Button>
            <Button variant="tonal" onClick={() => setOverlay('modal')}>
              Modal
            </Button>
            <Button variant="tonal" onClick={() => setOverlay('confirm')}>
              Confirm
            </Button>
            <Button variant="dangerTonal" onClick={() => setOverlay('danger')}>
              Danger confirm
            </Button>
          </Row>
        </Group>

        <Group title="Shell pieces">
          <AppHeader
            name="Kandy Lift Club"
            role="Owner"
            actions={
              <IconButton label="Notifications" dot>
                <Bell />
              </IconButton>
            }
          />
          <Row>
            <Wordmark />
            <span className="rounded-control bg-canvas p-3">
              <Logo onDark />
            </span>
          </Row>
          <SupportBar
            label="Support mode"
            businessName="Kandy Lift Club"
            reason="Billing question"
            changeLabel="Change reason"
            exitLabel="Exit"
            onChange={() => toast.info('Change')}
            onExit={() => toast.info('Exit')}
          />
          <div className="flex min-h-72 overflow-hidden rounded-card shadow-[inset_0_0_0_1px_var(--line)] max-md:hidden">
            <Sidebar label="Main" header={<Wordmark />}>
              {(['home', 'members', 'settings'] as const).map((key) => (
                <SidebarItem
                  key={key}
                  active={nav === key}
                  label={key}
                  icon={key === 'home' ? <Home /> : key === 'members' ? <Users /> : <Settings />}
                  count={key === 'members' ? 3 : undefined}
                  link={<a href="#playground" onClick={() => setNav(key)} />}
                />
              ))}
            </Sidebar>
          </div>
          <PinnedActionBar className="rounded-card">
            <Button block>Continue</Button>
          </PinnedActionBar>
        </Group>
      </div>

      <div className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-sm md:hidden">
        <Dock label="Main" groupId="mock-dock">
          {(['home', 'members', 'settings'] as const).map((key) => (
            <DockItem
              key={key}
              active={nav === key}
              label={key}
              icon={key === 'home' ? <Home /> : key === 'members' ? <Users /> : <Settings />}
              link={<a href="#playground" onClick={() => setNav(key)} />}
            />
          ))}
        </Dock>
      </div>

      <Dialog
        open={overlay === 'dialog'}
        onOpenChange={close}
        title="Edit branch"
        description="Changes apply immediately."
      >
        <TextField label="Branch name" defaultValue="Kandy" />
        <Button onClick={close}>Save</Button>
      </Dialog>
      <Sheet open={overlay === 'sheet'} onOpenChange={close} title="Invite staff">
        <TextField label="Email" placeholder="coach@example.com" />
        <Button onClick={close}>Send invite</Button>
      </Sheet>
      <Modal
        open={overlay === 'modal'}
        onOpenChange={close}
        title="Adaptive modal"
        description="A sheet on phones, a dialog on desktop."
      >
        <Button onClick={close}>Done</Button>
      </Modal>
      <ConfirmDialog
        open={overlay === 'confirm' || overlay === 'danger'}
        onOpenChange={close}
        title={overlay === 'danger' ? 'Suspend this business?' : 'Save changes?'}
        description="This takes effect straight away."
        confirmLabel={overlay === 'danger' ? 'Suspend' : 'Save'}
        tone={overlay === 'danger' ? 'danger' : 'default'}
        pending={pending}
        onConfirm={() => {
          setPending(true);
          setTimeout(() => {
            setPending(false);
            close();
          }, 1200);
        }}
      />
    </main>
  );
}
