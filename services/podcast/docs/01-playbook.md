# Podcast production playbook (service 21)

## What the service does
The service makes a branded podcast from plan to publish, and turns each episode into clips and posts.
1. Show plan: format, positioning, cadence, segments, the first 10 ideas.
2. Guests: research, vetting, invite drafts, recording release.
3. Episode: run sheet, recording (a person), edit and master to -16 LUFS, transcript, show notes, publish.
4. Clips: 3 to 8 clips per episode, posted through the social service (`social.post_set`).
5. Host-read ad scripts for campaigns and sponsors.
6. Monthly report.

## Who works on it
| Agent employee | Agents (skills) |
|---|---|
| Podcast Producer | show_strategist, episode_producer, ad_read_writer |
| Guest Booker | guest_researcher |
| Podcast Editor | show_notes_writer, clip_picker |
| Report Writer (shared) | reporter |

People still record the episodes and send the invites from their own mailbox.

## Approvals
| Gate | Kind | Who |
|---|---|---|
| Show plan | plan | creative_lead and client_approver |
| Guest shortlist | shortlist | creative_lead or client_approver |
| Run sheet and host script | script | creative_lead or client_approver |
| Final episode and notes | content | creative_lead or client_approver |
| Clips | creative (can be skipped after a trial) | creative_lead or client_approver |
| Ad reads | script | creative_lead and client_approver |

## KPIs
Shared codes: `reach`, `completion_rate`, `leads`, `sessions`. Service-only codes: `podcast.downloads_7d`, `podcast.downloads_30d`, `podcast.unique_listeners`, `podcast.followers`, `podcast.clip_views`.

## Packages (indicative prices, GBP per month)
| Tier | What it includes | Price |
|---|---|---|
| Podcast Starter | 2 episodes a month, audio only, show notes, 3 clips each | 2,000 |
| Podcast Growth | 4 episodes a month, video podcast, guest booking, 5 clips each | 4,000 |
| Podcast Network | Up to 3 shows, 8 episodes a month, ad reads, multi-language feeds | 7,500 |

## Open questions for Boss
1. Which host to use for feeds and stats (Transistor, Buzzsprout or Captivate).
2. Do we offer AI voice translation of episodes? That needs a voice_clone grant from each speaker.
