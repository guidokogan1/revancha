# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 2.2 | 2 to 6 | pass |
| shotsPerMatch | 9.2 | 8 to 24 | pass |
| onTargetRate | 0.49 | 0.35 to 0.7 | pass |
| passCompletion | 0.86 | 0.65 to 0.9 | pass |
| botPossession | 0.61 | 0.35 to 0.65 | pass |
| bunchingNearBall | 1.8 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 5.0 | 0 to 10 | pass |
| restartsPerMatch | 3.6 | 0 to 14 | pass |
| secondsToFirstShot | 14.0 | 0 to 25 | pass |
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
- pass · mentalityChangesShape: average team depth 29.5 m defending vs 45.7 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 11/20 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · swipeTowardsGoalShoots: 20/20 swipes at goal (gestures) shot
- pass · tapOnTeammatePasses: 20/20 taps on a teammate (gestures) reached him
- pass · swipeWithoutBallSlides: 20/20 swipes while defending (gestures) sent a player into a slide
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 0.0 against the first CPU vs -3.8 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 2.5 | 1-1 0-2 0-0 0-2 0-4 2-3 | 10.0 | 84 | 59 | 1.8 | 22 | 29.7 |
| potrero | ai | 0 | 1.0 | 1-0 0-1 0-1 | 7.7 | 88 | 51 | 1.9 | 21 | 34.5 |
| municipal | bot | 0 | 1.5 | 1-1 0-1 1-1 0-3 0-1 0-0 | 9.3 | 85 | 61 | 1.8 | 20 | 28.4 |
| municipal | ai | 0 | 2.3 | 0-2 0-1 1-3 | 10.0 | 92 | 46 | 1.9 | 25 | 31.9 |
| coloso | bot | 0 | 2.7 | 1-4 1-2 0-0 1-5 0-0 0-2 | 8.3 | 89 | 64 | 1.8 | 25 | 30.8 |
| coloso | ai | 0 | 3.3 | 1-0 0-4 1-4 | 9.7 | 90 | 45 | 1.9 | 26 | 33.6 |
| municipal | bot | -1 | 2.7 | 1-1 0-5 1-2 0-0 1-3 0-2 | 9.3 | 87 | 61 | 1.8 | 25 | 28.6 |
| municipal | bot | 1 | 2.7 | 0-1 0-0 1-1 0-5 1-3 1-3 | 10.0 | 86 | 49 | 2.0 | 21 | 33.8 |
