# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 4.7 | 2 to 6 | pass |
| shotsPerMatch | 10.0 | 8 to 24 | pass |
| onTargetRate | 0.79 | 0.35 to 0.85 | pass |
| passCompletion | 0.90 | 0.65 to 0.93 | pass |
| botPossession | 0.59 | 0.35 to 0.68 | pass |
| bunchingNearBall | 2.0 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 4.9 | 0 to 10 | pass |
| restartsPerMatch | 1.3 | 0 to 14 | pass |
| secondsToFirstShot | 15.5 | 0 to 25 | pass |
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
- pass · mentalityChangesShape: average team depth 30.6 m defending vs 42.1 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 46/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · holdingTheGoalOnlyAims: 20/20 held presses on the goal kept aiming, without shooting
- pass · theBallGoesToTheChosenPoint: 20/20 rounds put five shots, low and high to both posts and one to the middle, on the chosen point
- pass · onlyADrawnStrokeShoots: 20/20 times a short stroke or one drawn backwards did not shoot, and the back button left the aim
- pass · runReachesThePoint: 20/20 runs of 38 m ended on the chosen spot with a rival alongside
- pass · tapStopsTheRun: 20/20 taps during a run stopped it to decide
- pass · oneTapPasses: 20/20 taps passed to the teammate, and a press that slid back to the carrier did nothing
- pass · dragSendsItIntoSpace: 20/20 drags sent the ball to where the finger was lifted and a teammate ran onto it
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · keeperIsFlyingWhenTheBallArrives: seconds into the dive: 0.44 0.45 0.45 0.45 0.44 0.45 0.45 0.45 0.44 0.45 0.45 0.45 0.44 0.45 0.45 0.45 0.44 0.45 0.45 0.45
- pass · aRecoveryIsACounter: 20/20 recoveries went on as a counter while the team had attacked less
- pass · thereIsTimeToChooseTheSide: 20/20 rival shots from 8 to 27 m waited more than a second and a half, and the right side still saved them
- pass · youPlaceTheHeader: 20/20 crosses stopped to draw the header, and it went in where the stroke ended
- pass · postsAreReal: 20/20 balls on the post came back and said so, and one just inside went in
- pass · keeperTipsItToTheCorner: 20/20 parried shots near the post ended as our corner
- pass · softShotsBend: 20/20 placed shots curled out and came back to the drawn spot
- pass · rivalsPlayTheirWay: {"toque":{"passes":1.4,"far":17,"wide":11.4,"shots":47,"beat":0},"lejos":{"passes":0.3,"far":20.8,"wide":7,"shots":57,"beat":0},"encara":{"passes":0.5,"far":14.4,"wide":8.4,"shots":53,"beat":14},"bandas":{"passes":0.8,"far":16.5,"wide":24.8,"shots":43,"beat":0}}
- pass · passGoesIntoSpace: 20/20 passes with room ahead were met on the run, speeds 9.2 9.4 9.1 9.1 9.6 9.6 9 9.5 9.6 9.2 9.5 9.6 9.5 9.4 9.3 9.1 10.2 9.4 9.2 9.4
- pass · touchBeforeChoosing: 20/20 receivers took a touch before the next choice
- pass · offersAreApart: 20/20 times the three marked mates were in different directions
- pass · passFollowsItsLine: 20/20 received by the chosen mate, degrees off the line: 2.8 0.5 2.2 1.6 0 3.1 2.4 2.8 2.9 0.9 0.1 2.9 0.8 2.1 3.5 0.8 2.5 0.4 0.1 3.3
- pass · runnerBeatsHisMan: 20/20 runners left the defender behind, closest 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7 2.7
- pass · goalsAreCelebrated: 19/20 scorers ended with three mates around and nobody in front, 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3
- pass · aTapEndsTheParty: 20/20 taps went on to the kick-off
- pass · chosenSideDecidesTheSave: 30/30 shots were saved on the right side, and 30/30 went in on the wrong one
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 1.2 against the first CPU vs -7.0 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 6.2 | 3-4 2-6 2-6 1-3 1-3 0-6 | 12.3 | 92 | 56 | 2.0 | 24 | 31.6 |
| potrero | ai | 0 | 4.3 | 0-4 1-5 0-3 | 9.0 | 85 | 43 | 2.1 | 25 | 36.9 |
| municipal | bot | 0 | 4.0 | 2-3 2-4 0-3 1-3 0-1 0-5 | 8.7 | 89 | 58 | 2.0 | 21 | 31.8 |
| municipal | ai | 0 | 3.3 | 1-5 0-3 0-1 | 9.3 | 95 | 44 | 2.1 | 31 | 30.8 |
| coloso | bot | 0 | 3.8 | 2-1 1-3 3-3 1-4 1-2 1-1 | 9.0 | 91 | 63 | 2.0 | 18 | 31.0 |
| coloso | ai | 0 | 4.3 | 1-2 1-3 0-6 | 9.0 | 88 | 44 | 2.1 | 24 | 31.5 |
| municipal | bot | -1 | 4.3 | 1-2 1-3 3-4 1-1 1-4 1-4 | 8.8 | 92 | 64 | 2.0 | 22 | 30.7 |
| municipal | bot | 1 | 4.3 | 0-2 3-5 3-3 1-2 1-4 0-2 | 10.3 | 89 | 57 | 2.1 | 23 | 33.4 |
