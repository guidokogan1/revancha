# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 2.4 | 2 to 6 | pass |
| shotsPerMatch | 8.5 | 8 to 24 | pass |
| onTargetRate | 0.56 | 0.35 to 0.7 | pass |
| passCompletion | 0.87 | 0.65 to 0.9 | pass |
| botPossession | 0.61 | 0.35 to 0.65 | pass |
| bunchingNearBall | 1.8 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 4.8 | 0 to 10 | pass |
| restartsPerMatch | 2.6 | 0 to 14 | pass |
| secondsToFirstShot | 12.5 | 0 to 25 | pass |
| msPerStep | 0.06 | 0 to 0.6 | pass |

## Scenarios

- pass · kickoffSpacing: 0 rivals inside 9.5 m at kickoff
- pass · tapPassReachesTeammate: 20/20 taps reached a teammate
- pass · heldShotReachesGoal: 20/20 held shots from 20 m reached the goal line or the keeper
- pass · heldKickFollowsAim: 20/20 held kicks aimed sideways in midfield went that way instead of at goal
- pass · holdInTheirHalfShoots: 20/20 holds in the rival half shot at goal even when aimed sideways
- pass · holdInOwnHalfClears: 20/20 holds in the own half sent a high clearance upfield
- pass · longHoldLiftsTheBall: 20/20 long holds sent the ball above 2 m
- pass · spaceSwitchesWhenDefending: 20/20 Space presses far from the carrier switched to a closer teammate
- pass · passButtonPasses: 20/20 PASE taps reached a teammate
- pass · passButtonSwitches: 20/20 PASE presses without the ball switched player
- pass · shotButtonTapShoots: 20/20 quick TIRO taps in the rival half shot instead of passing
- pass · idleStickMarksTheCarrier: 20/20 times the player closed on the carrier with the stick released (touch assist)
- pass · holdBeforeTheBallStillKicks: 20/20 holds started before receiving still kicked on release
- pass · mentalityChangesShape: average team depth 30.3 m defending vs 41.4 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 55/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · tapGoalOnlyAims: 20/20 taps on the goal aimed and waited, without shooting
- pass · kickButtonShoots: 20/20 taps on Patear shot
- pass · releaseNeverShoots: 20/20 drags released on the goal kept aiming, and a tap on the grass went back
- pass · runReachesThePoint: 20/20 runs of 38 m ended on the chosen spot with a rival alongside
- pass · tapStopsTheRun: 20/20 taps during a run stopped it to decide
- pass · twoTapsPass: 20/20 first taps chose a teammate and second taps reached him
- pass · dragRuns: 20/20 drags ran with the ball to where the finger was lifted
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · tapInDefenceSlides: 20/20 taps while defending sent a player into a slide
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 1.0 against the first CPU vs -4.8 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 2.8 | 1-1 1-2 0-3 0-2 0-3 0-4 | 8.8 | 86 | 62 | 1.8 | 19 | 29.9 |
| potrero | ai | 0 | 1.3 | 0-0 0-2 0-2 | 9.7 | 88 | 46 | 2.0 | 31 | 29.3 |
| municipal | bot | 0 | 2.5 | 0-1 1-3 1-3 0-2 0-4 0-0 | 8.5 | 87 | 61 | 1.8 | 20 | 30.7 |
| municipal | ai | 0 | 3.3 | 0-2 0-3 1-4 | 10.0 | 88 | 43 | 2.0 | 27 | 32.4 |
| coloso | bot | 0 | 2.0 | 1-1 2-3 0-1 0-1 1-1 0-1 | 8.2 | 88 | 62 | 1.9 | 21 | 29.4 |
| coloso | ai | 0 | 2.7 | 1-3 0-3 0-1 | 8.7 | 84 | 48 | 1.9 | 30 | 34.9 |
| municipal | bot | -1 | 1.7 | 1-1 0-3 0-0 0-1 0-2 0-2 | 7.7 | 88 | 67 | 1.8 | 22 | 27.2 |
| municipal | bot | 1 | 3.8 | 2-3 1-3 1-2 1-3 0-7 0-0 | 9.5 | 87 | 53 | 1.9 | 22 | 32.8 |
