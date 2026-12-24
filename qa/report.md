# Revancha gameplay QA

Bot plays as the user, 9 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 2.4 | 2 to 6 | pass |
| shotsPerMatch | 8.4 | 8 to 24 | pass |
| onTargetRate | 0.58 | 0.35 to 0.7 | pass |
| passCompletion | 0.85 | 0.65 to 0.9 | pass |
| botPossession | 0.56 | 0.35 to 0.65 | pass |
| bunchingNearBall | 1.8 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 4.6 | 0 to 10 | pass |
| restartsPerMatch | 2.3 | 0 to 14 | pass |
| secondsToFirstShot | 18.4 | 0 to 25 | pass |
| msPerStep | 0.02 | 0 to 0.6 | pass |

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
- pass · mentalityChangesShape: average team depth 31.4 m defending vs 46.8 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 11/20 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · holdAndAimShoots: 20/20 holds aimed at goal shot
- pass · twoTapsPass: 20/20 first taps chose a teammate and second taps reached him
- pass · dragRuns: 20/20 drags ran with the ball to where the finger was lifted
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · tapInDefenceSlides: 20/20 taps while defending sent a player into a slide
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference -0.3 against the first CPU vs -3.7 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 2.3 | 1-2 0-3 0-1 | 8.3 | 83 | 57 | 1.8 | 24 | 28.9 |
| potrero | ai | 0 | 3.5 | 1-2 0-4 | 8.0 | 93 | 42 | 2.0 | 25 | 35.5 |
| municipal | bot | 0 | 2.0 | 1-1 0-1 0-3 | 9.0 | 83 | 56 | 1.9 | 26 | 29.6 |
| municipal | ai | 0 | 3.0 | 1-1 1-3 | 8.5 | 88 | 40 | 2.0 | 36 | 28.6 |
| coloso | bot | 0 | 3.0 | 1-3 1-2 0-2 | 8.0 | 89 | 55 | 1.8 | 29 | 32.7 |
| coloso | ai | 0 | 2.0 | 0-3 1-0 | 12.0 | 95 | 49 | 1.9 | 37 | 29.8 |
| municipal | bot | -1 | 2.7 | 1-3 0-3 0-1 | 6.3 | 89 | 59 | 1.9 | 17 | 26.5 |
| municipal | bot | 1 | 3.0 | 0-3 1-3 1-1 | 10.0 | 84 | 48 | 1.9 | 26 | 32.4 |
